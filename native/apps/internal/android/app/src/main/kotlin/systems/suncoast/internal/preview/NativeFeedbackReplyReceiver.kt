package systems.suncoast.internal.preview

import android.content.Context
import android.os.SystemClock
import io.flutter.plugin.common.MethodChannel
import systems.suncoast.notifications.FeedbackReply
import systems.suncoast.notifications.FeedbackReplyReceiver

/** Handles RemoteInput from the app's private notification action. */
class NativeFeedbackReplyReceiver : FeedbackReplyReceiver() {
    override fun enqueueReply(context: Context, reply: FeedbackReply) {
        if (!AndroidFeedbackPush.enrolled(context)) return
        PendingFeedbackReplies.enqueue(reply)
    }
}

internal object PendingFeedbackReplies {
    private data class Pending(val reply: FeedbackReply, val expires: Long)
    private val replies = ArrayDeque<Pending>()
    private const val lifetimeMs = 15 * 60 * 1000L
    var channel: MethodChannel? = null

    fun enqueue(reply: FeedbackReply) {
        cleanup()
        if (replies.any { it.reply.requestId == reply.requestId } || replies.size >= 8) return
        replies.add(Pending(reply, SystemClock.elapsedRealtime() + lifetimeMs))
        channel?.invokeMethod("replyReady", null)
    }

    fun next(): Map<String, String>? {
        cleanup()
        val reply = replies.firstOrNull()?.reply ?: return null
        return mapOf(
            "topicId" to reply.topicId,
            "releaseChannel" to reply.releaseChannel,
            "requestId" to reply.requestId.toString(),
            "message" to reply.message,
        )
    }

    fun acknowledge(requestId: String) {
        if (replies.firstOrNull()?.reply?.requestId?.toString() == requestId) replies.removeFirst()
    }

    fun clear() = replies.clear()

    fun discard() {
        if (replies.isNotEmpty()) replies.removeFirst()
    }

    private fun cleanup() {
        while (replies.firstOrNull()?.let { it.expires <= SystemClock.elapsedRealtime() } == true) {
            replies.removeFirst()
        }
    }
}
