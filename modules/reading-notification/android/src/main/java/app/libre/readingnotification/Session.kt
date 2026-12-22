package app.libre.readingnotification

// Pure logic, without Android: the same rules as src/timer/timer.ts.

/** `key` is the name the JS side knows. */
internal enum class Press(val key: String) {
  PAUSE("pause"),
  RESUME("resume"),
  FINISH("finish");

  companion object {
    fun of(key: String?): Press? = entries.find { it.key == key }
  }
}

/** Times are wall clock milliseconds, like the ones the JS side stores. */
internal data class Session(
  val title: String,
  /** Time read before `runningSince`. */
  val elapsedMs: Long,
  /** Null while paused. */
  val runningSince: Long?
) {
  /** A clock moved back adds nothing, and takes nothing away. */
  fun elapsedAt(now: Long): Long =
    if (runningSince == null) elapsedMs else elapsedMs + maxOf(0L, now - runningSince)

  /** Finishing starts with a pause. A second identical press changes nothing. */
  fun after(press: Press, at: Long): Session = when (press) {
    Press.RESUME -> if (runningSince == null) copy(runningSince = at) else this
    Press.PAUSE, Press.FINISH -> copy(elapsedMs = elapsedAt(at), runningSince = null)
  }
}

/** mm:ss, then h:mm:ss. */
internal fun formatElapsed(ms: Long): String {
  val seconds = ms / 1000
  val hours = seconds / 3600
  val rest = listOf(seconds / 60 % 60, seconds % 60)
    .joinToString(":") { it.toString().padStart(2, '0') }
  return if (hours == 0L) rest else "$hours:$rest"
}
