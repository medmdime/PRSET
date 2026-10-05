import React from 'react';
import { StyleSheet, View } from 'react-native';

import { Card } from '@/components/ui/Card';
import { Text } from '@/components/ui/Text';
import { IconCheck } from '@/components/ui/icons';
import { RecordBadge } from '@/components/records/RecordBadge';
import { useTheme } from '@/theme/ThemeProvider';
import { fonts, radius, space, withAlpha } from '@/theme/tokens';

type MockRow = { n: number; prev: string; kg: string; reps: string; done: boolean; record: boolean };

const ROWS: MockRow[] = [
  { n: 1, prev: '80 × 8', kg: '82,5', reps: '8', done: true, record: false },
  { n: 2, prev: '80 × 8', kg: '82,5', reps: '8', done: true, record: true },
  { n: 3, prev: '80 × 8', kg: '80', reps: '8', done: false, record: false },
];

/** Slide-1 mock (board 0.2): a mini set-table card on a 30·flex·54·48·46
 * grid. Rows 1–2 completed (success 8 % tint, green ✓ box 30), row 2 with
 * the record badge beside its previous value; row 3 pending (dimmed values,
 * empty 30-pt box) — the logger's set row in small. */
export function IntroMockSetTable() {
  const { c } = useTheme();
  return (
    <Card style={[styles.card, { transform: [{ rotate: '-2.5deg' }] }]}>
      <Text variant="headline">Développé couché</Text>
      <View style={styles.grid}>
        <View style={styles.indexCell}>
          <Text style={[styles.header, { color: c.t3 }]}>Série</Text>
        </View>
        <View style={styles.prevCell}>
          <Text style={[styles.header, { color: c.t3 }]}>Préc.</Text>
        </View>
        <View style={styles.kgCell}>
          <Text style={[styles.header, { color: c.t3, textAlign: 'center' }]}>Kg</Text>
        </View>
        <View style={styles.repsCell}>
          <Text style={[styles.header, { color: c.t3, textAlign: 'center' }]}>Reps</Text>
        </View>
        <View style={styles.checkCell} />
      </View>
      {ROWS.map((row) => (
        <View
          key={row.n}
          style={[styles.grid, styles.bodyRow, row.done ? { backgroundColor: withAlpha(c.success, 0.08) } : null]}
        >
          <View style={styles.indexCell}>
            <View style={[styles.indexDisc, { backgroundColor: c.s1 }]}>
              <Text style={[styles.indexText, { color: c.t2 }]}>{row.n}</Text>
            </View>
          </View>
          <View style={styles.prevCell}>
            <Text style={[styles.prevText, { color: c.t2 }]}>{row.prev}</Text>
            {row.record ? <RecordBadge size={16} /> : null}
          </View>
          <View style={[styles.kgCell, styles.field, { backgroundColor: c.s1 }]}>
            <Text style={[styles.fieldText, { color: row.done ? c.t1 : c.t3 }]}>{row.kg}</Text>
          </View>
          <View style={[styles.repsCell, styles.field, { backgroundColor: c.s1 }]}>
            <Text style={[styles.fieldText, { color: row.done ? c.t1 : c.t3 }]}>{row.reps}</Text>
          </View>
          <View style={styles.checkCell}>
            {row.done ? (
              <View style={[styles.checkDisc, { backgroundColor: c.success }]}>
                <IconCheck size={20} color={c.ink} />
              </View>
            ) : (
              <View style={[styles.emptyRing, { borderColor: withAlpha(c.t1, 0.3) }]} />
            )}
          </View>
        </View>
      ))}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { padding: space.lg, gap: space.sm },
  grid: { flexDirection: 'row', alignItems: 'center', gap: space.s6 },
  bodyRow: { borderRadius: radius.sm, paddingVertical: 5, paddingHorizontal: 2 },
  header: { fontFamily: fonts.sansBold, fontSize: 9, letterSpacing: 0.54, textTransform: 'uppercase' },
  indexCell: { width: 30, alignItems: 'center', justifyContent: 'center' },
  prevCell: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: space.xs },
  kgCell: { width: 54, alignItems: 'center', justifyContent: 'center' },
  repsCell: { width: 48, alignItems: 'center', justifyContent: 'center' },
  checkCell: { width: 46, flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: space.s6 },
  indexDisc: { width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  indexText: { fontFamily: fonts.sansSemiBold, fontSize: 12, fontVariant: ['tabular-nums'] },
  prevText: { fontSize: 11, fontVariant: ['tabular-nums'] },
  field: { height: 38, borderRadius: radius.row },
  fieldText: { fontFamily: fonts.sansSemiBold, fontSize: 16, fontVariant: ['tabular-nums'] },
  checkDisc: { width: 30, height: 30, borderRadius: radius.row, alignItems: 'center', justifyContent: 'center' },
  emptyRing: { width: 30, height: 30, borderRadius: radius.row, borderWidth: 1.5 },
});
