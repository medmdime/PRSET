# Podspec of the `prset-live-activity` local Expo module (H-010).
#
# Without this file Expo autolinking finds the module (expo-module.config.json)
# but has nothing to link, so `PrsetLiveActivityModule.swift` was never
# compiled into the app and `requireOptionalNativeModule('PrsetLiveActivity')`
# always returned null (the rest timer silently fell back to the T-016
# notification). Only the app-side files are listed: the widget UI and the App
# Intents compile in the `PRSETWidget` extension target, added at prebuild by
# `plugins/withLiveActivity.ts`, never in the app.

Pod::Spec.new do |s|
  s.name           = 'PrsetLiveActivity'
  s.version        = '1.0.0'
  s.summary        = 'PRSET rest-timer Live Activity bridge (ActivityKit)'
  s.description    = 'Starts, updates and ends the PRSET rest-timer Live Activity and hands the widget App Intent actions back to JS.'
  s.license        = 'GPL-3.0-only'
  s.author         = 'PRSET'
  s.homepage       = 'https://github.com/medmdime/PRSET'
  s.platforms      = { :ios => '16.4' }
  s.swift_version  = '5.9'
  s.source         = { git: 'https://github.com/medmdime/PRSET.git' }
  s.static_framework = true

  s.dependency 'ExpoModulesCore'

  s.source_files = 'PrsetLiveActivityModule.swift', 'PrsetRestAttributes.swift'
  s.pod_target_xcconfig = {
    'DEFINES_MODULE' => 'YES',
    'SWIFT_COMPILATION_MODE' => 'wholemodule'
  }
end
