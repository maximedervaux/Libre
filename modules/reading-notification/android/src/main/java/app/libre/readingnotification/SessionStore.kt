package app.libre.readingnotification

import android.content.Context
import android.content.SharedPreferences
import android.util.Log

private const val FILE = "app.libre.readingnotification"
private const val TITLE = "title"
private const val ELAPSED = "elapsedMs"
private const val RUNNING_SINCE = "runningSince"
private const val PENDING = "pending"

/**
 * What must survive the end of the process. Every write is a `commit`: it is on the disk before
 * Android may stop the process again. Only ReadingTimer uses it, under its lock.
 */
internal class SessionStore(context: Context) {
  private val file: SharedPreferences = context.getSharedPreferences(FILE, Context.MODE_PRIVATE)

  fun session(): Session? {
    val title = file.getString(TITLE, null) ?: return null
    val runningSince = if (file.contains(RUNNING_SINCE)) file.getLong(RUNNING_SINCE, 0L) else null
    return Session(title, file.getLong(ELAPSED, 0L), runningSince)
  }

  fun save(session: Session?) {
    file.edit().put(session).commit()
  }

  /** The session and the press together: one never goes without the other. */
  fun record(session: Session?, action: PendingAction) {
    val written = file.edit()
      .put(session)
      .putString(PENDING, PendingActions.add(pending(), action))
      .commit()
    // A full disk: the press is only in memory.
    if (!written) Log.w("ReadingNotification", "The press could not be written")
  }

  fun takePending(): List<PendingAction> {
    val stored = pending()
    if (stored.isEmpty()) return emptyList()
    file.edit().remove(PENDING).commit()
    return PendingActions.parse(stored)
  }

  private fun pending(): String = file.getString(PENDING, null) ?: ""

  private fun SharedPreferences.Editor.put(session: Session?): SharedPreferences.Editor {
    if (session == null) return remove(TITLE).remove(ELAPSED).remove(RUNNING_SINCE)
    putString(TITLE, session.title).putLong(ELAPSED, session.elapsedMs)
    return if (session.runningSince == null) {
      remove(RUNNING_SINCE)
    } else {
      putLong(RUNNING_SINCE, session.runningSince)
    }
  }
}
