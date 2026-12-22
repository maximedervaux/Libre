package app.libre.readingnotification

import android.app.Activity
import android.content.Context
import android.os.Build
import android.os.Bundle
import expo.modules.core.interfaces.Package
import expo.modules.core.interfaces.ReactActivityLifecycleListener

/** Found by Expo from its name: the only way to act before the app is drawn. */
class ReadingNotificationPackage : Package {
  override fun createReactActivityLifecycleListeners(
    activityContext: Context
  ): List<ReactActivityLifecycleListener> = listOf(BehindLock)
}

/**
 * Android remembers « show when locked » even once it has stopped the process: on a locked phone,
 * it would open the whole app again without the code. Each new activity starts behind the lock,
 * until OverLock has hidden the app.
 */
private object BehindLock : ReactActivityLifecycleListener {
  override fun onCreate(activity: Activity, savedInstanceState: Bundle?) {
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O_MR1) activity.setShowWhenLocked(false)
  }
}
