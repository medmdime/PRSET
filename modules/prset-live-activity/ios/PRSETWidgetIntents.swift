// App Intents behind the widget +15 s / Passer buttons (H-010).
//
// Interactive widget buttons need iOS 17+. Each intent only writes
// `{action, at}` to the shared App Group suite — the app polls it through
// `PrsetLiveActivityModule.takeWidgetAction()` (see `use-widget-actions.ts`)
// and applies it through `src/store/timer.ts`, so the store stays the single
// writer of timer state. Titles are fixed literals: the extension cannot read
// the JS i18n dictionary (`timer.extend` "+15 s", `timer.skip` "Passer").

import AppIntents
import Foundation

private func writePendingAction(_ action: String) {
  guard let defaults = UserDefaults(suiteName: PrsetLiveActivityGroup.suiteName) else { return }
  defaults.set(
    ["action": action, "at": Date.now.timeIntervalSince1970 * 1000],
    forKey: PrsetLiveActivityGroup.pendingActionKey)
}

struct PrsetExtendIntent: LiveActivityIntent {
  static var title: LocalizedStringResource = "+15 s"
  static var description = IntentDescription("Adds 15 seconds to the PRSET rest timer.")

  @Parameter(title: "Action")
  var action: String?

  init() {}

  func perform() async throws -> some IntentResult {
    writePendingAction("extend")
    return .result()
  }
}

struct PrsetSkipIntent: LiveActivityIntent {
  static var title: LocalizedStringResource = "Passer"
  static var description = IntentDescription("Skips the PRSET rest timer.")

  @Parameter(title: "Action")
  var action: String?

  init() {}

  func perform() async throws -> some IntentResult {
    writePendingAction("skip")
    return .result()
  }
}
