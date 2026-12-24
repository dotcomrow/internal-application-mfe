package systems.suncoast.internal.preview

import android.Manifest
import android.app.NotificationManager
import android.os.Build
import io.flutter.embedding.android.FlutterActivity
import io.flutter.embedding.engine.FlutterEngine
import io.flutter.plugin.common.MethodChannel

class MainActivity : FlutterActivity() {
    private var replyChannel: MethodChannel? = null
    private var pushChannel: MethodChannel? = null
    private var permissionResult: MethodChannel.Result? = null

    @Suppress("DEPRECATION")
    override fun onRequestPermissionsResult(requestCode: Int, permissions: Array<out String>, grantResults: IntArray) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults)
        if (requestCode == 731) {
            permissionResult?.success(AndroidFeedbackPush.permitted(this))
            permissionResult = null
        }
    }


    override fun configureFlutterEngine(flutterEngine: FlutterEngine) {
        super.configureFlutterEngine(flutterEngine)
        val channel = MethodChannel(
            flutterEngine.dartExecutor.binaryMessenger,
            "systems.suncoast.internal/feedback-replies",
        )
        channel.setMethodCallHandler { call, result ->
            when (call.method) {
                "nextReply" -> result.success(PendingFeedbackReplies.next())
                "acknowledgeReply" -> {
                    val id = call.arguments as? String
                    if (id != null) {
                        PendingFeedbackReplies.acknowledge(id)
                        getSystemService(NotificationManager::class.java).cancel(id, 0)
                    }
                    result.success(null)
                }
                "discardReply" -> {
                    PendingFeedbackReplies.discard()
                    result.success(null)
                }
                else -> result.notImplemented()
            }
        }
        replyChannel = channel
        PendingFeedbackReplies.channel = channel
        val enrollment = MethodChannel(flutterEngine.dartExecutor.binaryMessenger, "systems.suncoast.internal/android-push")
        enrollment.setMethodCallHandler { call, result ->
            when (call.method) {
                "alreadyEnrolled" -> result.success(AndroidFeedbackPush.enrolled(this))
                "requestPermission" -> {
                    if (AndroidFeedbackPush.permitted(this) || Build.VERSION.SDK_INT < 33) {
                        result.success(AndroidFeedbackPush.permitted(this))
                    } else if (permissionResult != null) {
                        result.error("permission", "Notification permission is already being requested.", null)
                    } else {
                        permissionResult = result
                        requestPermissions(arrayOf(Manifest.permission.POST_NOTIFICATIONS), 731)
                    }
                }
                "register" -> AndroidFeedbackPush.register(this, call.arguments as? Map<*, *>, result)
                "accept" -> {
                    AndroidFeedbackPush.accept(this, call.arguments as? String ?: "")
                    result.success(null)
                }
                "stop" -> {
                    AndroidFeedbackPush.stop(this)
                    result.success(null)
                }
                else -> result.notImplemented()
            }
        }
        pushChannel = enrollment
        AndroidFeedbackPush.channel = enrollment
    }

    override fun cleanUpFlutterEngine(flutterEngine: FlutterEngine) {
        if (PendingFeedbackReplies.channel === replyChannel) PendingFeedbackReplies.channel = null
        replyChannel?.setMethodCallHandler(null)
        replyChannel = null
        if (AndroidFeedbackPush.channel === pushChannel) AndroidFeedbackPush.channel = null
        pushChannel?.setMethodCallHandler(null)
        pushChannel = null
        super.cleanUpFlutterEngine(flutterEngine)
    }
}
