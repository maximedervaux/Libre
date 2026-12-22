package app.libre.readingnotification

import android.content.Context

/**
 * The session as the notification knows it. The JS side calls from its own thread, the buttons
 * arrive on the main one: the lock keeps each read and write whole. All in one process.
 */
internal object ReadingTimer {
  private val lock = Any()

  @Volatile
  private var listener: (() -> Unit)? = null

  fun show(context: Context, title: String, elapsedMs: Long, running: Boolean) {
    synchronized(lock) {
      val now = System.currentTimeMillis()
      val session = Session(title, elapsedMs, if (running) now else null)
      SessionStore(context).save(session)
      ReadingNotification.post(context, session, now)
    }
  }

  fun hide(context: Context) {
    synchronized(lock) {
      SessionStore(context).save(null)
      ReadingNotification.cancel(context)
    }
  }

  /**
   * Called on the main thread, with or without a running app. Without a session, nothing is shown
   * again, but the press is still recorded: only the JS side knows what to ignore.
   */
  fun press(context: Context, press: Press) {
    val at = System.currentTimeMillis()
    synchronized(lock) {
      val store = SessionStore(context)
      val session = store.session()?.after(press, at)
      if (session != null) ReadingNotification.post(context, session, at)
      store.record(session, PendingAction(press, at))
    }
    try {
      listener?.invoke()
    } catch (_: RuntimeException) {
      // The JS side is going away. The press is stored: it reads it when it starts again.
    }
  }

  fun takePending(context: Context): List<PendingAction> =
    synchronized(lock) { SessionStore(context).takePending() }

  fun listen(added: () -> Unit) {
    listener = added
  }

  /** On a reload, the new module may already listen: it stays. */
  fun stopListening(removed: () -> Unit) {
    if (listener === removed) listener = null
  }
}
