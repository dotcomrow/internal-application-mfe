import Flutter
import UIKit
import UserNotifications

@main
@objc class AppDelegate: FlutterAppDelegate, FlutterImplicitEngineDelegate {
  private let feedback = NativeFeedbackInbox()
  private var pushChannel: FlutterMethodChannel?
  private var pushSession: UUID?
  private var registrationTimeout: DispatchWorkItem?
  private var pushInstallationId: String {
    let key = "suncoast.applePush.installationId"
    if let existing = UserDefaults.standard.string(forKey: key) { return existing }
    let id = UUID().uuidString.lowercased()
    UserDefaults.standard.set(id, forKey: key)
    return id
  }

  override func application(
    _ application: UIApplication,
    didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]?
  ) -> Bool {
    let center = UNUserNotificationCenter.current()
    center.delegate = self
    feedback.registerCategory(on: center)
    return super.application(application, didFinishLaunchingWithOptions: launchOptions)
  }

  func didInitializeImplicitFlutterEngine(_ engineBridge: FlutterImplicitEngineBridge) {
    GeneratedPluginRegistrant.register(with: engineBridge.pluginRegistry)
    let messenger = engineBridge.applicationRegistrar.messenger()
    feedback.connect(messenger)
    let channel = FlutterMethodChannel(
      name: "systems.suncoast.internal/apple-push", binaryMessenger: messenger
    )
    pushChannel = channel
    channel.setMethodCallHandler { [weak self] call, result in
      guard let self = self else { return result(false) }
      switch call.method {
      case "register":
        self.registerPush(requestPermission: call.arguments as? Bool == true, result: result)
      case "stop":
        self.pushSession = nil
        self.registrationTimeout?.cancel()
        UIApplication.shared.unregisterForRemoteNotifications()
        result(nil)
      default:
        result(FlutterMethodNotImplemented)
      }
    }
  }

  private func registerPush(requestPermission: Bool, result: @escaping FlutterResult) {
    let session = UUID()
    pushSession = session
    registrationTimeout?.cancel()
    let center = UNUserNotificationCenter.current()
    let complete: (Bool) -> Void = { [weak self] allowed in
      DispatchQueue.main.async {
        guard let self = self, self.pushSession == session, allowed else {
          return result(false)
        }
        center.delegate = self
        self.feedback.registerCategory(on: center) { [weak self] ready in
          DispatchQueue.main.async {
            guard let self = self, self.pushSession == session else {
              return result(false)
            }
            guard ready else {
              return result(FlutterError(code: "reply_actions_unavailable", message: nil, details: nil))
            }
            result(true)
            let timeout = DispatchWorkItem { [weak self] in
              guard let self = self, self.pushSession == session else { return }
              self.pushChannel?.invokeMethod("registrationFailed", arguments: nil)
            }
            self.registrationTimeout = timeout
            DispatchQueue.main.asyncAfter(deadline: .now() + 20, execute: timeout)
            UIApplication.shared.registerForRemoteNotifications()
          }
        }
      }
    }
    center.getNotificationSettings { settings in
      switch settings.authorizationStatus {
      case .authorized, .provisional, .ephemeral:
        complete(true)
      case .notDetermined where requestPermission:
        center.requestAuthorization(options: [.alert, .badge, .sound]) { granted, _ in
          complete(granted)
        }
      default:
        complete(false)
      }
    }
  }

  override func application(
    _ application: UIApplication,
    didRegisterForRemoteNotificationsWithDeviceToken deviceToken: Data
  ) {
    super.application(application, didRegisterForRemoteNotificationsWithDeviceToken: deviceToken)
    guard pushSession != nil else { return }
    registrationTimeout?.cancel()
    pushChannel?.invokeMethod("registered", arguments: [
      "installationId": pushInstallationId,
      "apnsToken": deviceToken.map { String(format: "%02x", $0) }.joined(),
    ])
  }

  override func application(
    _ application: UIApplication,
    didFailToRegisterForRemoteNotificationsWithError error: Error
  ) {
    super.application(application, didFailToRegisterForRemoteNotificationsWithError: error)
    guard pushSession != nil else { return }
    registrationTimeout?.cancel()
    pushChannel?.invokeMethod("registrationFailed", arguments: nil)
  }

  override func userNotificationCenter(
    _ center: UNUserNotificationCenter,
    willPresent notification: UNNotification,
    withCompletionHandler completionHandler: @escaping (UNNotificationPresentationOptions) -> Void
  ) {
    if feedback.canReply(to: notification) {
      completionHandler([.banner, .list])
    } else {
      super.userNotificationCenter(center, willPresent: notification, withCompletionHandler: completionHandler)
    }
  }

  override func userNotificationCenter(
    _ center: UNUserNotificationCenter,
    didReceive response: UNNotificationResponse,
    withCompletionHandler completionHandler: @escaping () -> Void
  ) {
    if feedback.receive(response) {
      completionHandler()
    } else {
      super.userNotificationCenter(center, didReceive: response, withCompletionHandler: completionHandler)
    }
  }
}
