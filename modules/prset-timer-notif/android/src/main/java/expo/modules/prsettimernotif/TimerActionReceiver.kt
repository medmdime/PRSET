package expo.modules.prsettimernotif

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent

// Receives the notification's +15 s / Passer taps and drops them in the
// module's private prefs. JS takes each tap once via `takeWidgetAction`
// (same atomic take-and-clear shape as the iOS widget App Intents), so a
// tap is never applied twice, even across restarts.
class TimerActionReceiver : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent) {
    if (intent.action != TimerActionReceiver.ACTION) return
    val action = intent.getStringExtra(EXTRA_ACTION) ?: return
    if (action != "extend" && action != "skip") return
    context
      .getSharedPreferences(PREFS, Context.MODE_PRIVATE)
      .edit()
      .putString(KEY_ACTION, action)
      .putLong(KEY_AT, System.currentTimeMillis())
      .apply()
  }

  companion object {
    const val ACTION = "expo.modules.prsettimernotif.TIMER_ACTION"
    const val EXTRA_ACTION = "prset_timer_action"
    const val PREFS = "prset_timer_notif"
    const val KEY_ACTION = "pending_action"
    const val KEY_AT = "pending_at"
  }
}
