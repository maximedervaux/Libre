package app.libre.readingnotification

import android.app.Activity
import android.app.KeyguardManager
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.graphics.Color
import android.os.Build
import android.view.View
import android.view.ViewGroup
import androidx.core.content.ContextCompat
import java.lang.ref.WeakReference

/** `colors.paper` of src/shared/theme.ts. */
private const val PAPER = "#F7F2E7"

/**
 * During a session, the app stays visible over the lock screen, if it was on screen when the phone
 * was locked. The JS side then shows the session, in a window of its own. Everything else of the
 * app must stay behind the lock: a plain cover hides it as soon as the screen turns off, before
 * the JS side has drawn anything.
 *
 * Only on the main thread. Before Android 8.1, does nothing.
 */
internal class OverLock(private val context: Context, private val onChange: (Boolean) -> Unit) {
  private val keyguard = context.getSystemService(KeyguardManager::class.java)
  private var enabled = false
  private var locked = false
  private var activity = WeakReference<Activity>(null)
  private var cover: View? = null

  private val receiver = object : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) = when (intent.action) {
      // The lock itself may come a little later: the session is shown at once.
      Intent.ACTION_SCREEN_OFF -> change(true)
      // Turned on again before the phone was locked: back to the app.
      Intent.ACTION_SCREEN_ON -> change(keyguard.isKeyguardLocked)
      else -> change(false)
    }
  }

  fun follow(current: Activity?, enable: Boolean) {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O_MR1) return
    if (enable != enabled) {
      enabled = enable
      if (enable) listen() else stop()
    }
    attach(current)
  }

  /** Android may have created the activity again since the session started. */
  fun attach(current: Activity?) {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O_MR1 || current == null) return
    activity = WeakReference(current)
    current.setShowWhenLocked(enabled)
  }

  /** Asks for the code or the finger. False when the reader gives up. */
  fun unlock(current: Activity?, answer: (Boolean) -> Unit) {
    if (!keyguard.isKeyguardLocked) {
      change(false)
      return answer(true)
    }
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O_MR1 || current == null) return answer(false)
    keyguard.requestDismissKeyguard(current, object : KeyguardManager.KeyguardDismissCallback() {
      override fun onDismissSucceeded() {
        change(false)
        answer(true)
      }

      override fun onDismissCancelled() = answer(false)

      override fun onDismissError() = answer(false)
    })
  }

  private fun listen() {
    val filter = IntentFilter(Intent.ACTION_SCREEN_OFF).apply {
      addAction(Intent.ACTION_SCREEN_ON)
      addAction(Intent.ACTION_USER_PRESENT)
    }
    ContextCompat.registerReceiver(context, receiver, filter, ContextCompat.RECEIVER_NOT_EXPORTED)
  }

  private fun stop() {
    context.unregisterReceiver(receiver)
    change(false)
  }

  private fun change(now: Boolean) {
    if (now == locked) return
    locked = now
    if (now) hideApp() else showApp()
    onChange(now)
  }

  private fun hideApp() {
    val current = activity.get() ?: return
    val plain = View(current).apply {
      setBackgroundColor(Color.parseColor(PAPER))
      isClickable = true // no press goes through
    }
    current.addContentView(plain, ViewGroup.LayoutParams(-1, -1)) // MATCH_PARENT
    cover = plain
  }

  private fun showApp() {
    (cover?.parent as? ViewGroup)?.removeView(cover)
    cover = null
  }
}
