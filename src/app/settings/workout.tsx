import { useRouter } from 'expo-router';
import React, { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { RadioSheet, type RadioOption } from '@/components/settings/RadioSheet';
import { Row } from '@/components/settings/Row';
import { Section } from '@/components/settings/Section';
import { SegmentedRow } from '@/components/settings/SegmentedRow';
import { SettingsBack } from '@/components/settings/SettingsBack';
import { Field } from '@/components/ui/Field';
import { Screen } from '@/components/ui/Screen';
import type { SheetHandle } from '@/components/ui/Sheet';
import { Toggle } from '@/components/ui/Toggle';
import { clampRest, formatRest, isValidBar, REST_MAX_S, REST_MIN_S, REST_STEP_S } from '@/domain/settings-ranges';
import { useSettings, type TimerSoundName, type WeightIncrement } from '@/store/settings';

const REST_OPTIONS: RadioOption[] = [];
for (let s = REST_MIN_S; s <= REST_MAX_S; s += REST_STEP_S) REST_OPTIONS.push({ key: String(s), label: formatRest(s) });

const SOUND_KEYS: TimerSoundName[] = ['bell', 'beep', 'clack'];
const INCREMENTS = ['1', '1.25', '2.5', '5'];

/** S3 · Séance (screen spec 08). Every control writes `useSettings` immediately. */
export default function WorkoutScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const restDefaultS = useSettings((s) => s.restDefaultS);
  const restAutoStart = useSettings((s) => s.restAutoStart);
  const timerVibration = useSettings((s) => s.timerVibration);
  const timerSound = useSettings((s) => s.timerSound);
  const timerSoundName = useSettings((s) => s.timerSoundName);
  const weightIncrement = useSettings((s) => s.weightIncrement);
  const weightUnit = useSettings((s) => s.weightUnit);
  const showRpe = useSettings((s) => s.showRpe);
  const previousAsPlaceholder = useSettings((s) => s.previousAsPlaceholder);
  const barKg = useSettings((s) => s.barKg);
  const plateInventory = useSettings((s) => s.plateInventory);
  const keepAwake = useSettings((s) => s.keepAwake);
  const supersetRestAfterLastOnly = useSettings((s) => s.supersetRestAfterLastOnly);
  const set = useSettings((s) => s.set);
  const restRef = useRef<SheetHandle>(null);
  const soundRef = useRef<SheetHandle>(null);

  const barKey = barKg === 20 ? '20' : barKg === 15 ? '15' : barKg === 10 ? '10' : 'other';
  const [customBar, setCustomBar] = useState(String(barKg));
  const pairs = plateInventory.reduce((a, p) => a + p.pairs, 0);
  const unitLabel = weightUnit === 'kg' ? t('units.kg') : t('units.lb');
  const soundLabel =
    timerSoundName === 'bell' ? t('settings.pages.workout.sounds.bell') : timerSoundName === 'beep' ? t('settings.pages.workout.sounds.beep') : t('settings.pages.workout.sounds.clack');
  const soundOptions: RadioOption[] = SOUND_KEYS.map((k) => ({
    key: k,
    label: k === 'bell' ? t('settings.pages.workout.sounds.bell') : k === 'beep' ? t('settings.pages.workout.sounds.beep') : t('settings.pages.workout.sounds.clack'),
  }));

  return (
    <Screen title={t('settings.workout')} accessory={<SettingsBack />}>
      <Section title={t('settings.pages.workout.timerSection')}>
        <Row label={t('settings.pages.workout.restDefault')} value={formatRest(restDefaultS)} chevron onPress={() => restRef.current?.present()} />
        <Toggle label={t('settings.pages.workout.restAutoStart')} value={restAutoStart} onValueChange={(v) => set({ restAutoStart: v })} />
        <Toggle label={t('settings.pages.workout.timerVibration')} value={timerVibration} onValueChange={(v) => set({ timerVibration: v })} />
        <Toggle label={t('settings.pages.workout.timerSound')} value={timerSound} onValueChange={(v) => set({ timerSound: v })} />
        {timerSound ? <Row label={t('settings.pages.workout.sound')} value={soundLabel} chevron onPress={() => soundRef.current?.present()} /> : null}
      </Section>
      <Section title={t('settings.pages.workout.keyboardSection')}>
        <SegmentedRow
          label={`${t('settings.pages.workout.increment')} (${unitLabel})`}
          options={INCREMENTS.map((v) => ({ key: v, label: v.replace('.', ',') }))}
          value={String(weightIncrement)}
          onChange={(k) => set({ weightIncrement: Number(k) as WeightIncrement })}
        />
        <Toggle label={t('settings.pages.workout.showRpe')} value={showRpe} onValueChange={(v) => set({ showRpe: v })} />
        <Toggle
          label={t('settings.pages.workout.previousPlaceholder')}
          description={t('settings.pages.workout.previousPlaceholderHint')}
          value={previousAsPlaceholder}
          onValueChange={(v) => set({ previousAsPlaceholder: v })}
        />
      </Section>
      <Section title={t('settings.pages.workout.barSection')}>
        <SegmentedRow
          label={`${t('settings.pages.workout.barWeight')} (${unitLabel})`}
          options={[
            { key: '20', label: '20' },
            { key: '15', label: '15' },
            { key: '10', label: '10' },
            { key: 'other', label: t('settings.pages.workout.barOther') },
          ]}
          value={barKey}
          onChange={(k) => {
            if (k === 'other') {
              setCustomBar(String(barKg));
            } else {
              set({ barKg: Number(k) });
            }
          }}
        />
        {barKey === 'other' ? (
          <Field
            value={customBar}
            onChangeText={(txt) => {
              setCustomBar(txt);
              const n = Number(txt.replace(',', '.'));
              if (isValidBar(n)) set({ barKg: n });
            }}
            keyboardType="decimal-pad"
            error={customBar !== '' && !isValidBar(Number(customBar.replace(',', '.'))) ? t('errors.invalidNumber') : undefined}
          />
        ) : null}
        <Row
          label={t('settings.pages.workout.inventory')}
          value={t('settings.pages.workout.inventoryPairs', { count: pairs })}
          chevron
          onPress={() => router.push('/settings/plates')}
        />
      </Section>
      <Section title={t('settings.pages.workout.duringSection')}>
        <Toggle label={t('settings.pages.workout.keepAwake')} value={keepAwake} onValueChange={(v) => set({ keepAwake: v })} />
        <Toggle label={t('settings.pages.workout.supersetRest')} value={supersetRestAfterLastOnly} onValueChange={(v) => set({ supersetRestAfterLastOnly: v })} />
      </Section>
      <RadioSheet
        ref={restRef}
        title={t('settings.pages.workout.restDefault')}
        options={REST_OPTIONS}
        value={String(restDefaultS)}
        onChange={(k) => {
          set({ restDefaultS: clampRest(Number(k)) });
          restRef.current?.dismiss();
        }}
      />
      <RadioSheet
        ref={soundRef}
        title={t('settings.pages.workout.sound')}
        options={soundOptions}
        value={timerSoundName}
        onChange={(k) => {
          set({ timerSoundName: k as TimerSoundName });
          soundRef.current?.dismiss();
        }}
      />
    </Screen>
  );
}
