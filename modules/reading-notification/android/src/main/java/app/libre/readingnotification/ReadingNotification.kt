package app.libre.readingnotification

import android.annotation.SuppressLint
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import androidx.core.app.NotificationChannelCompat
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat

private const val CHANNEL = "reading"
private const val ID = 1
private const val PENDING_FLAGS = PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT

internal object ReadingNotification {
  /** Refused permission or channel turned off: Android ignores the call, without an error. */
  @SuppressLint("MissingPermission")
  fun post(context: Context, session: Session, now: Long) {
    val manager = NotificationManagerCompat.from(context)
    // Creating it again changes nothing, not even what the reader chose in the settings.
    manager.createNotificationChannel(
      NotificationChannelCompat.Builder(CHANNEL, NotificationManagerCompat.IMPORTANCE_LOW)
        .setName("Minuteur de lecture")
        .setShowBadge(false)
        .build()
    )
    manager.notify(ID, build(context, session, now))
  }

  fun cancel(context: Context) {
    NotificationManagerCompat.from(context).cancel(ID)
  }

  private fun build(context: Context, session: Session, now: Long) =
    NotificationCompat.Builder(context, CHANNEL)
      .setSmallIcon(R.drawable.reading_notification_icon)
      .setContentTitle(session.title)
      .setCategory(NotificationCompat.CATEGORY_STOPWATCH)
      .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
      .setPriority(NotificationCompat.PRIORITY_LOW) // Android 7, which has no channels
      .setOngoing(true)
      .setOnlyAlertOnce(true)
      .setLocalOnly(true) // the title does not leave the phone, not even for a watch
      .setContentIntent(openApp(context))
      .apply {
        if (session.runningSince != null) {
          // Android counts by itself from `when`: no code runs.
          setContentText("Lecture en cours")
          setWhen(now - session.elapsedAt(now))
          setShowWhen(true)
          setUsesChronometer(true)
          addAction(0, "Pause", broadcast(context, Press.PAUSE))
        } else {
          setContentText("En pause · ${formatElapsed(session.elapsedMs)}")
          setShowWhen(false)
          addAction(0, "Reprendre", broadcast(context, Press.RESUME))
        }
      }
      .addAction(0, "Terminer", finish(context))
      .build()

  private fun broadcast(context: Context, press: Press): PendingIntent {
    val intent = Intent(context, ActionReceiver::class.java)
      .setAction(press.key)
      .addFlags(Intent.FLAG_RECEIVER_FOREGROUND) // delivered at once: the time of the press counts
    return PendingIntent.getBroadcast(context, 0, intent, PENDING_FLAGS)
  }

  private fun finish(context: Context): PendingIntent {
    val intent = Intent(context, FinishActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
    return PendingIntent.getActivity(context, 0, intent, PENDING_FLAGS)
  }

  private fun openApp(context: Context): PendingIntent? =
    context.packageManager.getLaunchIntentForPackage(context.packageName)
      ?.let { PendingIntent.getActivity(context, 0, it, PENDING_FLAGS) }
}
