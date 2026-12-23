package app.libre.readingnotification

import android.Manifest
import android.content.Context
import android.os.Build
import android.os.Handler
import android.os.Looper
import androidx.core.app.NotificationManagerCompat
import expo.modules.interfaces.permissions.PermissionsResponseListener
import expo.modules.kotlin.Promise
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import expo.modules.kotlin.records.Field
import expo.modules.kotlin.records.Record
import expo.modules.kotlin.types.OptimizedRecord

/** `startedAtMs` also comes from JS: nothing here needs it, Expo leaves it out. */
@OptimizedRecord
internal data class ShownSession(
  @Field var title: String = "",
  @Field var elapsedMs: Long = 0,
  @Field var running: Boolean = false
) : Record

class ReadingNotificationModule : Module() {
  private val context: Context
    get() = appContext.applicationContext

  /** Kept in a property: `stopListening` compares it. */
  private val notifyJs: () -> Unit = { sendEvent("onAction") }

  private val main = Handler(Looper.getMainLooper())

  /** Only on the main thread. */
  private val overLock by lazy {
    OverLock(context) { sendEvent("onLockChange", mapOf("locked" to it)) }
  }

  override fun definition() = ModuleDefinition {
    Name("ReadingNotification")

    Events("onAction", "onLockChange")

    OnCreate { ReadingTimer.listen(notifyJs) }

    OnDestroy {
      ReadingTimer.stopListening(notifyJs)
      main.post { overLock.follow(null, false) }
    }

    OnActivityEntersForeground {
      main.post { overLock.attach(appContext.currentActivity) }
    }

    Function("showOverLock") { enabled: Boolean ->
      main.post { overLock.follow(appContext.currentActivity, enabled) }
      Unit
    }

    AsyncFunction("unlock") { promise: Promise ->
      main.post { overLock.unlock(appContext.currentActivity) { promise.resolve(it) } }
      Unit
    }

    Function("show") { session: ShownSession ->
      ReadingTimer.show(context, session.title, session.elapsedMs, session.running)
    }

    Function("hide") {
      ReadingTimer.hide(context)
    }

    Function("takePendingActions") {
      ReadingTimer.takePending(context).map {
        mapOf<String, Any>("action" to it.press.key, "at" to it.at)
      }
    }

    AsyncFunction("requestPermission") { promise: Promise ->
      requestPermission(promise)
    }
  }

  /** Android asks at most twice, then answers no by itself. Without an open screen, it is a no. */
  private fun requestPermission(promise: Promise) {
    val manager = NotificationManagerCompat.from(context)
    val permissions = appContext.permissions
    if (
      Build.VERSION.SDK_INT < Build.VERSION_CODES.TIRAMISU ||
      permissions == null ||
      manager.areNotificationsEnabled()
    ) {
      promise.resolve(manager.areNotificationsEnabled())
      return
    }
    permissions.askForPermissions(
      PermissionsResponseListener { promise.resolve(manager.areNotificationsEnabled()) },
      Manifest.permission.POST_NOTIFICATIONS
    )
  }
}
