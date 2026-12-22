package app.libre.readingnotification

import org.junit.Assert.assertEquals
import org.junit.Test

class SessionTest {
  private val running = Session("Dune", 1_000, 10_000)

  @Test fun pauseKeepsTheTimeOfThePress() {
    val paused = running.after(Press.PAUSE, 15_000)
    assertEquals(Session("Dune", 6_000, null), paused)
    assertEquals(paused, paused.after(Press.PAUSE, 99_000))
    assertEquals(paused, running.after(Press.FINISH, 15_000))
    assertEquals(Session("Dune", 6_000, 20_000), paused.after(Press.RESUME, 20_000))
  }

  @Test fun aClockMovedBackAddsNothing() = assertEquals(1_000L, running.elapsedAt(5_000))

  @Test fun elapsedIsWrittenLikeInTheApp() {
    assertEquals("00:00", formatElapsed(0))
    assertEquals("12:34", formatElapsed(754_999))
    assertEquals("1:00:05", formatElapsed(3_605_000))
  }

  @Test fun quickPressesAreAllKept() {
    val first = PendingAction(Press.PAUSE, 1)
    val second = PendingAction(Press.RESUME, 2)
    val stored = PendingActions.add(PendingActions.add("", first), second)
    assertEquals(listOf(first, second), PendingActions.parse(stored))
    assertEquals(listOf(second), PendingActions.parse("bad,pause:x,resume:2"))
    assertEquals(emptyList<PendingAction>(), PendingActions.parse(""))
  }
}
