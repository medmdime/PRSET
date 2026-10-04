package expo.modules.prsettimernotif

import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.os.Build
import androidx.core.app.NotificationCompat
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

// Android rest-timer surface (T-114, spec 03 §3.9): a persistent
// notification with a native countdown chronometer (`setUsesChronometer` +
// `setChronometerCountDown`, counting down to `endsAt`) plus +15 s / Passer
// actions. Same JS contract as the iOS Live Activity module
// (`isSupported` / `start` / `update` / `end` / `takeWidgetAction`), so the
// shared TS mirror layer (`native.ts`) drives both platforms.
//
// Everything resolves a safe fallback instead of rejecting: where the
// module is missing (Expo Go) or the OS too old, TS degrades to the T-016
// local notification.

class PrsetTimerNotifModule : Module() {
  companion object {
    const val CHANNEL_ID = "prset-rest-timer"
    const val NOTIFICATION_ID = 1701
    const val REQUEST_CONTENT = 1
    const val REQUEST_EXTEND = 2
    const val REQUEST_SKIP = 3
  }

  // Every function returns its result (the DSL resolves the promise with it)
  // and none throws: a missing context or a revoked permission answers
  // false / null, and the TS layer falls back to the plain notification.
  override fun definition() = ModuleDefinition {
    Name("PrsetTimerNotif")

    AsyncFunction("isSupported") { Build.VERSION.SDK_INT >= Build.VERSION_CODES.O }

    // `totalS` is part of the shared contract with the iOS module; the
    // Android chronometer only needs the end time.
    AsyncFunction("start") { exerciseName: String, nextSetLabel: String, endsAt: Double, _: Double ->
      startTimer(exerciseName, nextSetLabel, endsAt)
    }

    AsyncFunction("update") { endsAt: Double, _: Double -> updateTimer(endsAt) }

    AsyncFunction("end") { endTimer() }

    AsyncFunction("takeWidgetAction") { takeWidgetAction() }
  }

  private fun startTimer(exerciseName: String, nextSetLabel: String, endsAt: Double): Boolean {
    val context = appContext.reactContext ?: return false
    showNotification(context, exerciseName, nextSetLabel, endsAt)
    return true
  }

  // Labels ride on the last `start` (the TS layer restarts on label change,
  // mirroring the iOS surface): re-post with the stored labels.
  private fun updateTimer(endsAt: Double): Boolean {
    val context = appContext.reactContext ?: return false
    val prefs = context.getSharedPreferences(TimerActionReceiver.PREFS, Context.MODE_PRIVATE)
    val exerciseName = prefs.getString("last_exercise", null) ?: return false
    val nextSetLabel = prefs.getString("last_next_set", null) ?: return false
    showNotification(context, exerciseName, nextSetLabel, endsAt)
    return true
  }

  private fun endTimer(): Boolean {
    return try {
      val manager = appContext.reactContext?.getSystemService(Context.NOTIFICATION_SERVICE) as? NotificationManager
      manager?.cancel(NOTIFICATION_ID)
      true
    } catch (_: Exception) {
      false
    }
  }

  // Atomically takes `{action: 'extend' | 'skip', at: ms}` written by
  // `TimerActionReceiver` and clears it. Null when nothing is pending.
  private fun takeWidgetAction(): Map<String, Any>? {
    return try {
      val context = appContext.reactContext ?: return null
      val prefs = context.getSharedPreferences(TimerActionReceiver.PREFS, Context.MODE_PRIVATE)
      val action = prefs.getString(TimerActionReceiver.KEY_ACTION, null) ?: return null
      val at = prefs.getLong(TimerActionReceiver.KEY_AT, 0L)
      prefs.edit()
        .remove(TimerActionReceiver.KEY_ACTION)
        .remove(TimerActionReceiver.KEY_AT)
        .apply()
      mapOf("action" to action, "at" to at.toDouble())
    } catch (_: Exception) {
      null
    }
  }

  private fun showNotification(context: Context, exerciseName: String, nextSetLabel: String, endsAt: Double) {
    val manager = context.getSystemService(Context.NOTIFICATION_SERVICE) as? NotificationManager
      ?: return
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
      val channel = NotificationChannel(CHANNEL_ID, "PRSET · Repos", NotificationManager.IMPORTANCE_LOW)
      manager.createNotificationChannel(channel)
    }
    // Remember the labels so `update` (endsAt-only) can re-post them.
    context.getSharedPreferences(TimerActionReceiver.PREFS, Context.MODE_PRIVATE)
      .edit()
      .putString("last_exercise", exerciseName)
      .putString("last_next_set", nextSetLabel)
      .apply()

    val flags = PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
    val contentIntent = PendingIntent.getActivity(
      context,
      REQUEST_CONTENT,
      context.packageManager.getLaunchIntentForPackage(context.packageName),
      flags,
    )
    val extendIntent = PendingIntent.getBroadcast(
      context,
      REQUEST_EXTEND,
      Intent(TimerActionReceiver.ACTION).setPackage(context.packageName)
        .putExtra(TimerActionReceiver.EXTRA_ACTION, "extend"),
      flags,
    )
    val skipIntent = PendingIntent.getBroadcast(
      context,
      REQUEST_SKIP,
      Intent(TimerActionReceiver.ACTION).setPackage(context.packageName)
        .putExtra(TimerActionReceiver.EXTRA_ACTION, "skip"),
      flags,
    )
    val skipLabel = if (java.util.Locale.getDefault().language == "fr") "Passer" else "Skip"
    val smallIcon = try {
      context.applicationInfo.icon
    } catch (_: Exception) {
      android.R.drawable.ic_lock_idle_alarm
    }
    val notification = NotificationCompat.Builder(context, CHANNEL_ID)
      .setContentTitle(exerciseName)
      .setContentText(nextSetLabel)
      .setSmallIcon(smallIcon)
      .setContentIntent(contentIntent)
      .setOngoing(true)
      .setOnlyAlertOnce(true)
      .setWhen(endsAt.toLong())
      .setUsesChronometer(true)
      .setChronometerCountDown(true)
      .addAction(0, "+15 s", extendIntent)
      .addAction(0, skipLabel, skipIntent)
      .build()
    try {
      manager.notify(NOTIFICATION_ID, notification)
    } catch (_: SecurityException) {
      // POST_NOTIFICATIONS revoked: the in-app timer is unaffected.
    }
  }
}
