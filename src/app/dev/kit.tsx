import React, { useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { router } from 'expo-router';

import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Chip } from '@/components/ui/Chip';
import { EmptyState } from '@/components/ui/EmptyState';
import { Field, NumberDisplayField } from '@/components/ui/Field';
import { IconButton } from '@/components/ui/IconButton';
import { Screen } from '@/components/ui/Screen';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { Sheet, type SheetHandle } from '@/components/ui/Sheet';
import { Skeleton } from '@/components/ui/Skeleton';
import { Stepper } from '@/components/ui/Stepper';
import { Text } from '@/components/ui/Text';
import { Toggle } from '@/components/ui/Toggle';
import { confirm } from '@/store/dialog';
import { useSettings } from '@/store/settings';
import { showToast } from '@/store/toast';
import { space } from '@/theme/tokens';

export default function Kit() {
  const [seg, setSeg] = useState('a');
  const [chip, setChip] = useState(false);
  const [toggle, setToggle] = useState(false);
  const [field, setField] = useState('');
  const [step, setStep] = useState(5);
  const [numFocused, setNumFocused] = useState(false);
  const sheetRef = useRef<SheetHandle>(null);
  const theme = useSettings((s) => s.theme);
  const set = useSettings((s) => s.set);
  if (!__DEV__) return null;
  return (
    <Screen title="UI Kit" fixed={false}>
      <View style={styles.section}>
        <Text variant="hSm">Theme</Text>
        <View style={styles.row}>
          <Button title="Dark" onPress={() => set({ theme: 'dark' })} variant={theme === 'dark' ? 'primary' : 'secondary'} size="sm" />
          <Button title="Light" onPress={() => set({ theme: 'light' })} variant={theme === 'light' ? 'primary' : 'secondary'} size="sm" />
          <Button title="System" onPress={() => set({ theme: 'system' })} variant={theme === 'system' ? 'primary' : 'secondary'} size="sm" />
        </View>
      </View>
      <Card>
        <Text variant="headline">Card + Text</Text>
        <Text tone="t2">Body text in t2, caption in t3.</Text>
        <Text variant="num" tabular>
          80 × 8 tabular
        </Text>
      </Card>
      <View style={styles.section}>
        <Text variant="hSm">Buttons</Text>
        <View style={styles.row}>
          <Button title="Primary" onPress={() => showToast({ message: 'Primary pressed' })} />
          <Button title="Ghost" variant="ghost" onPress={() => {}} />
          <Button title="Destructive" variant="destructive" onPress={() => {}} />
        </View>
        <IconButton icon="plus" label="Add" onPress={() => showToast({ message: 'IconButton' })} />
      </View>
      <View style={styles.section}>
        <Text variant="hSm">Chip & Segmented</Text>
        <Chip label="Selectable" selected={chip} onPress={() => setChip(!chip)} />
        <SegmentedControl options={[{ key: 'a', label: '8S' }, { key: 'b', label: '3M' }, { key: 'c', label: 'Tout' }]} value={seg} onChange={setSeg} />
      </View>
      <View style={styles.section}>
        <Text variant="hSm">Field & NumberDisplayField</Text>
        <Field label="Nom" value={field} onChangeText={setField} placeholder="Placeholder" />
        <Field label="Error" value="" onChangeText={() => {}} error="Erreur exemple" placeholder="Erreur" />
        <NumberDisplayField value="80" placeholder="—" focused={numFocused} onPress={() => setNumFocused(!numFocused)} />
        <NumberDisplayField value={null} placeholder="KG" focused={false} onPress={() => {}} />
      </View>
      <View style={styles.section}>
        <Text variant="hSm">Toggle & Stepper</Text>
        <Toggle value={toggle} onValueChange={setToggle} label="Activer" description="Description" />
        <Stepper value={step} onChange={setStep} step={1} min={0} max={20} />
      </View>
      <View style={styles.section}>
        <Text variant="hSm">Sheet</Text>
        <Button title="Open sheet" onPress={() => sheetRef.current?.present()} />
        <Sheet ref={sheetRef} snapPoints={['50%']} scrim title="Sheet demo">
          <Text>Sheet content — scrim, handle, pan-down to close.</Text>
          <Button title="Close" onPress={() => sheetRef.current?.dismiss()} variant="ghost" />
        </Sheet>
      </View>
      <View style={styles.section}>
        <Text variant="hSm">Toast & Dialog</Text>
        <Button title="Show toast 2.5s" onPress={() => showToast({ message: 'Toast court' })} variant="secondary" />
        <Button title="Show undo 5s" onPress={() => showToast({ message: 'Série supprimée', action: { label: 'Annuler', onPress: () => showToast({ message: 'Annulé' }) } })} variant="secondary" />
        <Button
          title="Confirm"
          onPress={async () => {
            const res = await confirm({ title: 'Supprimer ?', body: 'Action destructive.', confirmLabel: 'Supprimer', destructive: true });
            showToast({ message: `Confirm: ${String(res)}` });
          }}
          variant="ghost"
        />
      </View>
      <View style={styles.section}>
        <Text variant="hSm">Dev screens</Text>
        <Button title="Seed demo data" variant="secondary" onPress={() => router.push('/dev/seed' as never)} />
      </View>
      <View style={styles.section}>
        <Text variant="hSm">Empty & Skeleton</Text>
        <EmptyState title="Rien ici" body="Ajoute ta première séance." cta={{ title: 'Commencer', onPress: () => {} }} />
        <Skeleton width="100%" height={48} />
        <Skeleton width={80} height={16} radius={8} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  section: { gap: space.md, marginBottom: space.xl },
  row: { flexDirection: 'row', gap: space.sm, flexWrap: 'wrap', alignItems: 'center' },
});
