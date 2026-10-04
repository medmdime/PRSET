// Expo module bridging Apple HealthKit (T-113).
//
// JS entry: `modules/prset-healthkit/src/index.ts` (`loadPrsetHealthkit`),
// consumed by `src/integrations/health/ios.ts` behind the `HealthAdapter`
// seam. No third-party dependency: `react-native-health` 1.19.0 calls
// `[RCTCallableJSModules setBridge:]` (removed in React Native 0.86, New
// Architecture), so HealthKit is exposed directly through the Expo Modules
// API instead.
//
// Every function resolves a safe fallback (false / null) instead of
// rejecting, so the TS layer can stay `try/catch`-free and the Health card
// keeps working where HealthKit is unavailable (Expo Go, iPad without the
// Health app, denied permissions).

import ExpoModulesCore
import Foundation
import HealthKit

public class PrsetHealthkitModule: Module {
  private let store = HKHealthStore()

  public func definition() -> ModuleDefinition {
    Name("PrsetHealthkit")

    AsyncFunction("isAvailable") { () -> Bool in
      HKHealthStore.isHealthDataAvailable()
    }

    // Requests share (body mass, workouts, workout energy) + read (body
    // mass). Resolves true when the system sheet completes without error.
    // Note: HealthKit never reveals which types were granted, so a denial
    // surfaces later as empty reads / failed saves, which the sync layer
    // already treats as "denied" without crashing.
    AsyncFunction("requestPermissions") { (promise: Promise) in
      guard let bodyMass = HKObjectType.quantityType(forIdentifier: .bodyMass),
        let energy = HKObjectType.quantityType(forIdentifier: .activeEnergyBurned)
      else {
        promise.resolve(false)
        return
      }
      let share: Set<HKSampleType> = [bodyMass, energy, HKWorkoutType.workoutType()]
      let read: Set<HKObjectType> = [bodyMass]
      self.store.requestAuthorization(toShare: share, read: read) { _, error in
        promise.resolve(error == nil)
      }
    }

    // Saves a strength-training session with its duration and, when known,
    // the estimated energy (kcal, T-113 `estimateKcal`). Resolves the
    // workout UUID string, or nil when HealthKit refused the save.
    AsyncFunction("writeWorkout") {
      (startedAt: Double, endedAt: Double, kcal: Double?, title: String, promise: Promise) in
      let start = Date(timeIntervalSince1970: startedAt / 1000)
      let end = Date(timeIntervalSince1970: endedAt / 1000)
      guard end > start else {
        promise.resolve(nil as String?)
        return
      }
      var energy: HKQuantity? = nil
      if let kcal {
        energy = HKQuantity(unit: HKUnit.kilocalorie(), doubleValue: kcal)
      }
      let workout = HKWorkout(
        activityType: .traditionalStrengthTraining,
        start: start,
        end: end,
        workoutEvents: nil,
        totalEnergyBurned: energy,
        totalDistance: nil,
        metadata: [HKMetadataKeyWorkoutBrandName: "PRSET", "HKWorkoutTitle": title]
      )
      self.store.save(workout) { _, error in
        promise.resolve(error == nil ? workout.uuid.uuidString : nil)
      }
    }

    // Latest body-mass sample, or nil when none exists / unreadable.
    // Resolves `["kg": Double, "at": Double (epoch ms)]`.
    AsyncFunction("readLatestWeight") { (promise: Promise) in
      guard let bodyMass = HKObjectType.quantityType(forIdentifier: .bodyMass) else {
        promise.resolve(nil as [String: Double]?)
        return
      }
      let sort = NSSortDescriptor(key: HKSampleSortIdentifierEndDate, ascending: false)
      let query = HKSampleQuery(
        sampleType: bodyMass, predicate: nil, limit: 1, sortDescriptors: [sort]
      ) { _, samples, _ in
        guard let sample = samples?.first as? HKQuantitySample else {
          promise.resolve(nil as [String: Double]?)
          return
        }
        let kg = sample.quantity.doubleValue(for: HKUnit.gramUnit(with: .kilo))
        promise.resolve(["kg": kg, "at": sample.endDate.timeIntervalSince1970 * 1000])
      }
      self.store.execute(query)
    }

    // Saves a body-mass sample dated `at` (epoch ms). Resolves silently on
    // failure: writes are best-effort, the local measurement stays canonical.
    AsyncFunction("writeWeight") { (kg: Double, at: Double, promise: Promise) in
      guard let bodyMass = HKObjectType.quantityType(forIdentifier: .bodyMass) else {
        promise.resolve(false)
        return
      }
      let date = Date(timeIntervalSince1970: at / 1000)
      let quantity = HKQuantity(unit: HKUnit.gramUnit(with: .kilo), doubleValue: kg)
      let sample = HKQuantitySample(
        type: bodyMass, quantity: quantity, start: date, end: date)
      self.store.save(sample) { _, error in
        promise.resolve(error == nil)
      }
    }
  }
}
