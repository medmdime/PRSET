// Widget extension entry point (H-010).
//
// Compiled into the `PRSETWidget` extension target only (copied there at
// prebuild by `plugins/withLiveActivity.ts`). Shares `PrsetRestAttributes`
// with the app target.

import SwiftUI
import WidgetKit

@main
struct PRSETWidgetBundle: WidgetBundle {
  var body: some Widget {
    PRSETRestWidget()
  }
}
