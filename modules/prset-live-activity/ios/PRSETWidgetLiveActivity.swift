// Lock-screen banner + Dynamic Island for the rest timer (H-010).
//
// The countdown is native: `Text(timerInterval:endsAt, countsDown:)` ticks
// without JS. The system throttles ActivityKit updates, so the module only
// pushes on start / ±15 s / end (debounced in `native.ts`), never per second.
// Ring colours are fixed Wake-timer neutrals (white veil on black), matching
// the board "Hors de l'app · Dynamic Island" mock — the widget cannot read
// `src/theme/tokens.ts`, hence the literals (app UI rule does not apply here).

import ActivityKit
import SwiftUI
import WidgetKit

struct PRSETRestWidget: Widget {
  var body: some WidgetConfiguration {
    ActivityConfiguration(for: PrsetRestAttributes.self) { context in
      // Lock-screen banner.
      HStack(spacing: 12) {
        restRing(progress: ringProgress(context: context), size: 40)
        VStack(alignment: .leading, spacing: 2) {
          Text(context.state.exerciseName)
            .font(.caption)
            .foregroundStyle(.secondary)
          Text(timerInterval: countdown(context), countsDown: true)
            .font(.title2.monospacedDigit().bold())
        }
        Spacer()
        Button(intent: PrsetExtendIntent()) {
          Text("+15 s").font(.headline)
        }
        .buttonStyle(.bordered)
        Button(intent: PrsetSkipIntent()) {
          Text("Passer").font(.headline)
        }
        .buttonStyle(.bordered)
      }
      .padding(12)
      .activityBackgroundTint(.black)
    } dynamicIsland: { context in
      DynamicIsland {
        // Expanded island: name, native countdown, two actions.
        DynamicIslandExpandedRegion(.leading) {
          restRing(progress: ringProgress(context: context), size: 36)
        }
        DynamicIslandExpandedRegion(.trailing) {
          VStack(alignment: .trailing, spacing: 2) {
            Text(context.state.exerciseName).font(.caption).foregroundStyle(.secondary)
            Text(timerInterval: countdown(context), countsDown: true)
              .font(.headline.monospacedDigit())
          }
        }
        DynamicIslandExpandedRegion(.bottom) {
          HStack {
            Button(intent: PrsetExtendIntent()) { Text("+15 s") }.buttonStyle(.bordered)
            Button(intent: PrsetSkipIntent()) { Text("Passer") }.buttonStyle(.bordered)
          }
        }
      } compactLeading: {
        restRing(progress: ringProgress(context: context), size: 20)
      } compactTrailing: {
        Text(timerInterval: countdown(context), countsDown: true)
          .font(.caption.monospacedDigit())
      } minimal: {
        Text(timerInterval: countdown(context), countsDown: true)
          .font(.caption2.monospacedDigit())
      }
    }
  }

  private func countdown(_ context: ActivityViewContext<PrsetRestAttributes>) -> ClosedRange<Date> {
    Date()...Date(timeIntervalSince1970: context.state.endsAt / 1000)
  }

  /// Fraction of rest elapsed (0 → just started, 1 → done).
  private func ringProgress(context: ActivityViewContext<PrsetRestAttributes>) -> Double {
    let totalMs = Double(max(1, context.state.totalSeconds)) * 1000
    let remainingMs = max(0, context.state.endsAt - Date.now.timeIntervalSince1970 * 1000)
    return min(1, max(0, 1 - remainingMs / totalMs))
  }

  private func restRing(progress: Double, size: CGFloat) -> some View {
    ZStack {
      Circle().stroke(.white.opacity(0.16), lineWidth: 3)
      Circle()
        .trim(from: 0, to: progress)
        .stroke(.white, style: StrokeStyle(lineWidth: 3, lineCap: .round))
        .rotationEffect(.degrees(-90))
    }
    .frame(width: size, height: size)
  }
}
