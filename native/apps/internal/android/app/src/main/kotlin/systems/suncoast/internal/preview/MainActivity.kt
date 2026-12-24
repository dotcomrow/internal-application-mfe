package systems.suncoast.internal.preview

import io.flutter.embedding.android.FlutterActivity
import io.flutter.embedding.engine.FlutterEngine
import io.flutter.plugin.common.MethodChannel

class MainActivity : FlutterActivity() {
    private var replyChannel: MethodChannel? = null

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
                    PendingFeedbackReplies.acknowledge(call.arguments as? String ?: "")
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
    }

    override fun cleanUpFlutterEngine(flutterEngine: FlutterEngine) {
        if (PendingFeedbackReplies.channel === replyChannel) PendingFeedbackReplies.channel = null
        replyChannel?.setMethodCallHandler(null)
        replyChannel = null
        super.cleanUpFlutterEngine(flutterEngine)
    }
}
