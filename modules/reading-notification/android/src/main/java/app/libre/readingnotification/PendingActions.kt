package app.libre.readingnotification

/** A button pressed, that the JS side has not read yet. */
internal data class PendingAction(val press: Press, val at: Long)

/** The queue as stored text: « pause:1000,resume:2000 », oldest first. */
internal object PendingActions {
  fun add(stored: String, action: PendingAction): String {
    val added = "${action.press.key}:${action.at}"
    return if (stored.isEmpty()) added else "$stored,$added"
  }

  /** Skips what it cannot read rather than losing the rest. */
  fun parse(stored: String): List<PendingAction> = stored.split(',').mapNotNull { entry ->
    val press = Press.of(entry.substringBefore(':'))
    val at = entry.substringAfter(':', "").toLongOrNull()
    if (press == null || at == null) null else PendingAction(press, at)
  }
}
