// Shared ActivityKit attributes for the PRSET rest timer (H-010).
//
// This file is the single source of truth, compiled into BOTH the app target
// (via the `prset-live-activity` Expo module) and the `PRSETWidget` extension
// target (copied there at prebuild by `plugins/withLiveActivity.ts`). Keep it
// dependency-free apart from ActivityKit so both targets accept it.

import ActivityKit
import Foundation

public struct PrsetRestAttributes: ActivityAttributes {
  public struct ContentState: Codable, Hashable {
    /// Epoch ms the rest ends (the widget counts down to this natively).
    public var endsAt: Double
    /// Total rest seconds (for the progress ring).
    public var totalSeconds: Int
    /// Exercise display name, e.g. "Développé couché".
    public var exerciseName: String

    public init(endsAt: Double, totalSeconds: Int, exerciseName: String) {
      self.endsAt = endsAt
      self.totalSeconds = totalSeconds
      self.exerciseName = exerciseName
    }
  }

  /// Next-set label, e.g. "Série 3 · 80 × 8" (fixed at start, shown expanded).
  public var nextSetLabel: String

  public init(nextSetLabel: String) {
    self.nextSetLabel = nextSetLabel
  }
}

/// App Group suite shared by the app and the widget extension (H-010).
public enum PrsetLiveActivityGroup {
  public static let suiteName = "group.app.prset.mobile"
  /// Key the +15 s / Passer App Intents write `{action, at}` to; the app polls
  /// it through `PrsetLiveActivityModule.takeWidgetAction()`.
  public static let pendingActionKey = "prset.liveactivity.pendingAction"
}
