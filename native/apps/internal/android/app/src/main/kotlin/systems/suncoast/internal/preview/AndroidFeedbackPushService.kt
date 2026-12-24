package systems.suncoast.internal.preview

import android.Manifest
import android.app.Application
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Build
import android.os.Handler
import android.os.Looper
import com.google.firebase.FirebaseApp
import com.google.firebase.FirebaseOptions
import com.google.firebase.installations.FirebaseInstallations
import com.google.firebase.messaging.FirebaseMessaging
import com.google.firebase.messaging.FirebaseMessagingService
import com.google.firebase.messaging.RemoteMessage
import io.flutter.plugin.common.MethodChannel
import org.json.JSONObject
import java.util.UUID
import java.util.concurrent.Executors
import systems.suncoast.notifications.FeedbackReplyAction

class InternalAndroidApplication : Application() {
    override fun onCreate() {
        super.onCreate()
        @Suppress("DEPRECATION")
        val settings = packageManager.getApplicationInfo(packageName, PackageManager.GET_META_DATA).metaData
        if (settings?.getBoolean("systems.suncoast.platform.push_notifications_enabled", true) != false) {
            AndroidFeedbackPush.restore(this)
        }
    }
}

internal object AndroidFeedbackPush {
    private const val STORED_OPTIONS = "options"
    private const val ACCEPTED = "enrolled"
    private const val INSTALLATION = "installation"
    private val fields = listOf("projectId", "senderId", "appId", "apiKey", "packageId")
    private val idPattern = Regex("[A-Za-z0-9_-]{22}")
    private val firebaseSettings = Executors.newSingleThreadExecutor()

    var channel: MethodChannel? = null
    private fun prefs(context: Context) = context.getSharedPreferences("android-notifications", Context.MODE_PRIVATE)

    fun enrolled(context: Context): Boolean = prefs(context).getBoolean(ACCEPTED, false)

    fun permitted(context: Context): Boolean {
        val allowed = Build.VERSION.SDK_INT < 33 ||
            context.checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) == PackageManager.PERMISSION_GRANTED
        return allowed && context.getSystemService(NotificationManager::class.java).areNotificationsEnabled()
    }

    private fun initialize(context: Context, options: JSONObject): Boolean {
        if (options.optString("packageId") != context.packageName) return false
        if (fields.any { options.optString(it).isBlank() }) return false
        val app = FirebaseApp.getApps(context).firstOrNull { it.name == FirebaseApp.DEFAULT_APP_NAME }
        if (app != null) return app.options.applicationId == options.optString("appId")
        val firebase = FirebaseOptions.Builder()
            .setProjectId(options.getString("projectId"))
            .setGcmSenderId(options.getString("senderId"))
            .setApplicationId(options.getString("appId"))
            .setApiKey(options.getString("apiKey"))
            .build()
        FirebaseApp.initializeApp(context, firebase)
        return true
    }

    fun restore(context: Context) {
        if (!enrolled(context)) return
        val encoded = prefs(context).getString(STORED_OPTIONS, null) ?: return
        runCatching { initialize(context, JSONObject(encoded)) }
    }

    fun register(context: Context, raw: Map<*, *>?, result: MethodChannel.Result) {
        if (raw == null || !permitted(context)) return result.success(null)
        val options = JSONObject()
        for (key in fields) options.put(key, raw[key] as? String ?: return result.success(null))
        if (!initialize(context, options)) return result.error("configuration", "Android push is unavailable.", null)

        val preferences = prefs(context)
        val id = preferences.getString(INSTALLATION, null) ?: UUID.randomUUID().toString()
        preferences.edit().putString(STORED_OPTIONS, options.toString()).putString(INSTALLATION, id).apply()
        FirebaseMessaging.getInstance().register().addOnCompleteListener { registration ->
            if (!registration.isSuccessful) {
                result.error("registration", "Android could not register for push.", null)
            } else {
                FirebaseInstallations.getInstance().id.addOnCompleteListener { firebaseId ->
                    val value = if (firebaseId.isSuccessful) firebaseId.result else null
                    if (value != null && idPattern.matches(value)) {
                        result.success(mapOf("installationId" to id, "firebaseId" to value))
                    } else {
                        result.error("registration", "Android could not register for push.", null)
                    }
                }
            }
        }
    }

    fun accept(context: Context, id: String, result: MethodChannel.Result) {
        val appContext = context.applicationContext
        val preferences = prefs(appContext)
        firebaseSettings.execute {
            if (id != preferences.getString(INSTALLATION, null) || !permitted(appContext)) {
                result.success(false)
                return@execute
            }
            val accepted = runCatching {
                val messaging = FirebaseMessaging.getInstance()
                // FID-mode auto-init can wait for Firebase Installations.
                messaging.isAutoInitEnabled = true
                val stillCurrent = synchronized(preferences) {
                    val current = id == preferences.getString(INSTALLATION, null) && permitted(appContext)
                    if (current) preferences.edit().putBoolean(ACCEPTED, true).apply()
                    current
                }
                if (!stillCurrent) messaging.isAutoInitEnabled = false
                stillCurrent
            }
            accepted.fold(
                onSuccess = { result.success(it) },
                onFailure = { result.error("registration", "Android could not enable push.", null) },
            )
        }
    }

    fun registeredAgain(context: Context, firebaseId: String) {
        val id = prefs(context).getString(INSTALLATION, null)
        if (id == null || !enrolled(context) || !idPattern.matches(firebaseId)) return
        Handler(Looper.getMainLooper()).post {
            channel?.invokeMethod("refreshEnrollment", mapOf("installationId" to id, "firebaseId" to firebaseId))
        }
    }

    fun stop(context: Context, result: MethodChannel.Result) {
        val appContext = context.applicationContext
        val preferences = prefs(appContext)
        synchronized(preferences) {
            preferences.edit().remove(ACCEPTED).remove(INSTALLATION).apply()
        }
        appContext.getSystemService(NotificationManager::class.java).cancelAll()
        PendingFeedbackReplies.clear()
        firebaseSettings.execute {
            val stopped = runCatching {
                if (FirebaseApp.getApps(appContext).any { it.name == FirebaseApp.DEFAULT_APP_NAME }) {
                    val messaging = FirebaseMessaging.getInstance()
                    messaging.isAutoInitEnabled = false
                    messaging.unregister().addOnCompleteListener { FirebaseInstallations.getInstance().delete() }
                }
            }
            stopped.fold(
                onSuccess = { result.success(null) },
                onFailure = { result.error("registration", "Android could not stop push.", null) },
            )
        }
    }
}

class AndroidFeedbackPushService : FirebaseMessagingService() {
    override fun onRegistered(installationId: String) {
        AndroidFeedbackPush.registeredAgain(this, installationId)
    }

    override fun onMessageReceived(message: RemoteMessage) {
        val expected = when (packageName) {
            "systems.suncoast.internal.preview" -> "preview"
            "systems.suncoast.internal" -> "production"
            else -> return
        }
        if (!AndroidFeedbackPush.enrolled(this) || !AndroidFeedbackPush.permitted(this)) return
        val data = message.data
        if (data["kind"] != "signal_feedback" || data["release_channel"] != expected) return
        val topic = data["topic_id"] ?: return
        if (!Regex("[1-9][0-9]{0,11}").matches(topic)) return
        val request = data["request_id"] ?: return
        val requestId = runCatching { UUID.fromString(request) }.getOrNull() ?: return
        if (requestId.toString() != request || requestId.version() != 4) return
        val manager = getSystemService(NotificationManager::class.java)
        val channelId = "signal-feedback"
        if (Build.VERSION.SDK_INT >= 26) {
            manager.createNotificationChannel(NotificationChannel(channelId, "Signal feedback", NotificationManager.IMPORTANCE_HIGH))
        }
        val open = PendingIntent.getActivity(
            this, request.hashCode(), Intent(this, MainActivity::class.java)
                .addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP or Intent.FLAG_ACTIVITY_CLEAR_TOP),
            PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT,
        )
        val action = FeedbackReplyAction.create(
            this, NativeFeedbackReplyReceiver::class.java, topic, expected, request, "Reply", android.R.drawable.ic_menu_send,
        )
        @Suppress("DEPRECATION")
        val builder = if (Build.VERSION.SDK_INT >= 26) Notification.Builder(this, channelId) else Notification.Builder(this)
        manager.notify(request, 0, builder
            .setSmallIcon(android.R.drawable.ic_dialog_email)
            .setContentTitle("New Signal feedback")
            .setContentText("Reply to the sender from Internal.")
            .setContentIntent(open)
            .setVisibility(Notification.VISIBILITY_PRIVATE)
            .setOnlyAlertOnce(true)
            .setAutoCancel(true)
            .addAction(action)
            .build())
    }
}
