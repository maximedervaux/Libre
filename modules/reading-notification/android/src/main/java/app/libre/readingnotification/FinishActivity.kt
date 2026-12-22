package app.libre.readingnotification

import android.app.Activity
import android.os.Bundle

/**
 * « Terminer »: pauses, opens the app, and closes without showing anything.
 * Since Android 12, a receiver started by a notification may not open an activity; an activity may.
 * On a locked phone, Android starts it only once unlocked.
 *
 * The app opens as from its icon, and finds the press in the queue: a link to the end of session
 * screen would stay in its task, and open that screen again on later returns.
 */
class FinishActivity : Activity() {
  override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(savedInstanceState)
    ReadingTimer.press(applicationContext, Press.FINISH)
    packageManager.getLaunchIntentForPackage(packageName)?.let { startActivity(it) }
    finish()
  }
}
