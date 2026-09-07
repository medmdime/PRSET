// Expo module bridging the rest timer to ActivityKit (H-010).
//
// JS entry: `modules/prset-live-activity/src/index.ts` (`loadPrsetLiveActivity`).
// The widget UI lives in `PRSETWidgetLiveActivity.swift` (extension target,
// added at prebuild by `plugins/withLiveActivity.ts`).
//
// The `start` / `update` / `end` closures are `async`, so they resolve to the
// Swift-concurrency `AsyncFunction` overload (`ConcurrentFunctionDefinition`
// in ExpoModulesCore 57). That overload has no `.runOnQueue(_:)` modifier —
// chaining it made the compiler pick the synchronous overload and fail with
// "cannot pass function of type 'async -> Bool' to parameter expecting
// synchronous function type" (L-000). ActivityKit calls are thread-agnostic.

import ActivityKit
import ExpoModulesCore
import Foundation

public class PrsetLiveActivityModule: Module {
  private var currentActivity: Activity<PrsetRestAttributes>?

  public func definition() -> ModuleDefinition {
    Name("PrsetLiveActivity")

    // iOS 16.2+: is the OS version + user setting able to show activities?
    // JS calls this before start/update/end (see `native.ts`).
    AsyncFunction("isSupported") { () -> Bool in
      guard #available(iOS 16.2, *) else { return false }
      return ActivityAuthorizationInfo().areActivitiesEnabled
    }

    AsyncFunction("start") {
      (exerciseName: String, nextSetLabel: String, endsAt: Double, totalSeconds: Int) -> Bool in
      guard #available(iOS 16.2, *) else { return false }
      guard ActivityAuthorizationInfo().areActivitiesEnabled else { return false }
      // One rest timer at a time: ending a stale activity keeps the island
      // from showing two countdowns after a fast skip → start sequence.
      await self.endCurrent()
      let attributes = PrsetRestAttributes(nextSetLabel: nextSetLabel)
      let state = PrsetRestAttributes.ContentState(
        endsAt: endsAt, totalSeconds: totalSeconds, exerciseName: exerciseName)
      do {
        self.currentActivity = try Activity.request(
          attributes: attributes,
          content: .init(state: state, staleDate: nil),
          pushType: nil)
        return true
      } catch {
        self.currentActivity = nil
        return false
      }
    }

    AsyncFunction("update") { (endsAt: Double, totalSeconds: Int) -> Bool in
      guard #available(iOS 16.2, *) else { return false }
      guard let activity = await self.liveCurrent() else { return false }
      guard let exerciseName = await self.currentExerciseName() else { return false }
      let state = PrsetRestAttributes.ContentState(
        endsAt: endsAt, totalSeconds: totalSeconds, exerciseName: exerciseName)
      await activity.update(.init(state: state, staleDate: nil))
      return true
    }

    AsyncFunction("end") { () -> Bool in
      guard #available(iOS 16.2, *) else { return false }
      await self.endCurrent()
      return true
    }

    // Atomically takes the `{action, at}` dict the widget App Intents wrote to
    // the App Group suite (H-010 §2) and clears it, so each tap applies once.
    // Returns nil when nothing is pending.
    AsyncFunction("takeWidgetAction") { () -> [String: Any]? in
      guard let defaults = UserDefaults(suiteName: PrsetLiveActivityGroup.suiteName) else { return nil }
      guard let pending = defaults.dictionary(forKey: PrsetLiveActivityGroup.pendingActionKey) else { return nil }
      defaults.removeObject(forKey: PrsetLiveActivityGroup.pendingActionKey)
      return pending
    }
  }

  @available(iOS 16.2, *)
  private func liveCurrent() async -> Activity<PrsetRestAttributes>? {
    if let current = currentActivity { return current }
    // The app may have restarted while the island was still up: adopt it so
    // update/end keep working instead of orphaning the activity.
    let adopted = Activity<PrsetRestAttributes>.activities.first
    currentActivity = adopted
    return adopted
  }

  @available(iOS 16.2, *)
  private func currentExerciseName() async -> String? {
    guard let activity = await liveCurrent() else { return nil }
    return activity.content.state.exerciseName
  }

  @available(iOS 16.2, *)
  private func endCurrent() async {
    guard let activity = await liveCurrent() else {
      currentActivity = nil
      return
    }
    await activity.end(nil, dismissalPolicy: .immediate)
    currentActivity = nil
  }
}
