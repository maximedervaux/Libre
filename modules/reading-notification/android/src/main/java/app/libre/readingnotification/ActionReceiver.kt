package app.libre.readingnotification

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent

/** « Pause » and « Reprendre », without unlocking the phone nor opening the app. */
class ActionReceiver : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent) {
    val press = Press.of(intent.action) ?: return
    ReadingTimer.press(context.applicationContext, press)
  }
}
