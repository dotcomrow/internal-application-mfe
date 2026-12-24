import Foundation
import UserNotifications
#if os(iOS)
import Flutter
#elseif os(macOS)
import FlutterMacOS
#endif

final class NativeFeedbackInbox {
  private static let category = "SUNCOAST_SIGNAL_FEEDBACK"
  private static let action = "SUNCOAST_SIGNAL_FEEDBACK_REPLY"
  private let lifetime: TimeInterval = 15 * 60
  private var replies: [(values: [String: String], received: TimeInterval, finish: () -> Void)] = []
  private var channel: FlutterMethodChannel?

  func registerCategory(
    on center: UNUserNotificationCenter,
    completion: ((Bool) -> Void)? = nil
  ) {
    let reply = UNTextInputNotificationAction(
      identifier: Self.action,
      title: "Reply",
      options: [.authenticationRequired],
      textInputButtonTitle: "Send",
      textInputPlaceholder: "Reply to feedback"
    )
    let category = UNNotificationCategory(
      identifier: Self.category, actions: [reply], intentIdentifiers: []
    )
    center.getNotificationCategories { current in
      var categories = current.filter { $0.identifier != Self.category }
      categories.insert(category)
      center.setNotificationCategories(categories)
      if let completion = completion {
        center.getNotificationCategories { registered in
          completion(registered.contains { category in
            category.identifier == Self.category && category.actions.contains {
              $0.identifier == Self.action && $0 is UNTextInputNotificationAction
            }
          })
        }
      }
    }
  }

  func connect(_ messenger: FlutterBinaryMessenger) {
    let channel = FlutterMethodChannel(
      name: "systems.suncoast.internal/feedback-replies", binaryMessenger: messenger
    )
    self.channel = channel
    channel.setMethodCallHandler { [weak self] call, result in
      guard let self = self else { return result(nil) }
      switch call.method {
      case "nextReply":
        self.removeExpired()
        result(self.replies.first?.values)
      case "acknowledgeReply":
        if let id = call.arguments as? String, self.replies.first?.values["requestId"] == id {
          self.replies.removeFirst().finish()
        }
        result(nil)
      case "discardReply":
        if !self.replies.isEmpty { self.replies.removeFirst().finish() }
        result(nil)
      default:
        result(FlutterMethodNotImplemented)
      }
    }
  }

  func canReply(to notification: UNNotification) -> Bool {
    notification.request.content.categoryIdentifier == Self.category
  }

  func receive(_ response: UNNotificationResponse, completion: @escaping () -> Void) -> Bool {
    let content = response.notification.request.content
    guard response.actionIdentifier == Self.action,
          canReply(to: response.notification),
          let response = response as? UNTextInputNotificationResponse,
          let feedback = content.userInfo["signal_feedback"] as? [String: Any],
          feedback["version"] as? Int == 1,
          let topic = feedback["topic_id"] as? String,
          let release = feedback["release_channel"] as? String,
          let id = feedback["request_id"] as? String else { return false }
    let values = [
      "topicId": topic, "releaseChannel": release,
      "requestId": id.lowercased(), "message": response.userText
    ]
    DispatchQueue.main.async {
      self.removeExpired()
      guard self.replies.count < 8,
            !self.replies.contains(where: { $0.values["requestId"] == values["requestId"] })
      else {
        completion()
        return
      }
      var pendingCompletion: (() -> Void)? = completion
      let finish = {
        let callback = pendingCompletion
        pendingCompletion = nil
        callback?()
      }
      self.replies.append((values, ProcessInfo.processInfo.systemUptime, finish))
      // Give Flutter time to acknowledge the reply without holding the OS action indefinitely.
      DispatchQueue.main.asyncAfter(deadline: .now() + 12) { finish() }
      self.channel?.invokeMethod("replyReady", arguments: nil)
    }
    return true
  }

  private func removeExpired() {
    let oldest = ProcessInfo.processInfo.systemUptime - lifetime
    while let first = replies.first, first.received < oldest {
      replies.removeFirst().finish()
    }
  }
}
