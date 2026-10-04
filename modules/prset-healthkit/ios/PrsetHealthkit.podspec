# Podspec of the `prset-healthkit` local Expo module (T-113).
#
# Same shape as `modules/prset-live-activity/ios/PrsetLiveActivity.podspec`:
# without this file Expo autolinking finds the module
# (expo-module.config.json) but has nothing to link, so the Swift file is
# never compiled into the app and `requireOptionalNativeModule` returns null.

Pod::Spec.new do |s|
  s.name           = 'PrsetHealthkit'
  s.version        = '1.0.0'
  s.summary        = 'PRSET HealthKit bridge (workouts + body mass)'
  s.description    = 'Reads and writes strength-training workouts and body-mass samples through Apple HealthKit for the PRSET health sync.'
  s.license        = 'GPL-3.0-only'
  s.author         = 'PRSET'
  s.homepage       = 'https://github.com/medmdime/PRSET'
  s.platforms      = { :ios => '15.1' }
  s.swift_version  = '5.9'
  s.source         = { git: 'https://github.com/medmdime/PRSET.git' }
  s.static_framework = true

  s.dependency 'ExpoModulesCore'

  s.source_files = 'PrsetHealthkitModule.swift'
  s.pod_target_xcconfig = {
    'DEFINES_MODULE' => 'YES',
    'SWIFT_COMPILATION_MODE' => 'wholemodule'
  }
end
