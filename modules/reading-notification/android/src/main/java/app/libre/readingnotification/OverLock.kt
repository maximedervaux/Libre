package app.libre.readingnotification

import android.app.Activity
import android.app.Dialog
import android.app.KeyguardManager
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.graphics.Color
import android.graphics.drawable.ColorDrawable
import android.os.Build
import android.view.ViewGroup.LayoutParams.MATCH_PARENT
import android.view.WindowManager
import androidx.core.content.ContextCompat
import java.lang.ref.WeakReference

/** `colors.paper` of src/shared/theme.ts. */
private const val PAPER = "#F7F2E7"

/**
 * During a session, the app stays visible over the lock screen, if it was on screen when the phone
 * was locked. The JS side then shows the session, in a window of its own. Everything else of the
 * app must stay behind the lock: a plain cover hides it as soon as the screen turns off, before
 * the JS side has drawn anything. The rule: over the lock only while covered. An unlocked phone may
 * be locked with its screen on, without a word: the app is then behind the lock already.
 *
 * Only on the main thread. Before Android 8.1, does nothing.
 */
internal class OverLock(private val context: Context, private val onChange: (Boolean) -> Unit) {
  private val keyguard = context.getSystemService(KeyguardManager::class.java)
  private var enabled = false
  private var locked = false
  private var activity = WeakReference<Activity>(null)
  private var cover: Dialog? = null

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

  /**
   * On each return too: Android may have created the activity again, or the phone may have been
   * locked or unlocked without a word.
   */
  fun attach(current: Activity?) {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O_MR1 || current == null) return
    if (activity.get() !== current) {
      removeCover()
      activity = WeakReference(current)
    }
    if (!enabled) return
    change(keyguard.isKeyguardLocked)
    if (locked) cover()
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
    // Exported: USER_PRESENT comes from another app of the system. Only the system may send these.
    ContextCompat.registerReceiver(context, receiver, filter, ContextCompat.RECEIVER_EXPORTED)
  }

  private fun stop() {
    context.unregisterReceiver(receiver)
    change(false)
  }

  private fun change(now: Boolean) {
    if (now == locked) return
    locked = now
    if (now) cover() else uncover()
    onChange(now)
  }

  private fun cover() {
    addCover()
    if (cover != null) showWhenLocked(true)
  }

  private fun uncover() {
    showWhenLocked(false)
    removeCover()
  }

  private fun showWhenLocked(show: Boolean) {
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O_MR1) activity.get()?.setShowWhenLocked(show)
  }

  /** A window: over the alerts and sheets already open, and under the session, opened after it. */
  private fun addCover() {
    val current = activity.get()
    if (cover != null || current == null || current.isFinishing || current.isDestroyed) return
    val plain = Dialog(current, android.R.style.Theme_Translucent_NoTitleBar).apply {
      setCancelable(false)
      window?.setBackgroundDrawable(ColorDrawable(Color.parseColor(PAPER)))
      window?.setLayout(MATCH_PARENT, MATCH_PARENT)
    }
    try {
      plain.show()
      cover = plain
    } catch (_: WindowManager.BadTokenException) {
      // Android has already removed the activity: without a cover, it stays behind the lock.
    }
  }

  private fun removeCover() {
    try {
      cover?.dismiss()
    } catch (_: IllegalArgumentException) {
      // Its activity is gone, and the window with it.
    }
    cover = null
  }
}
