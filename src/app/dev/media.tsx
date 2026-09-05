import React, { useCallback, useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';

import { catalog } from '@/catalog/index';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { fedbBaseUrl, gvBaseUrl, mediaUrl } from '@/lib/media';
import { space } from '@/theme/tokens';

type Probe = { key: string; kind: 'thumb' | 'gif'; url: string };
type ProbeResult = Probe & { state: 'pending' | 'ok' | 'error'; detail: string };

/** First catalogue entries that actually carry a media key. */
function firstMediaKeys(count: number): string[] {
  const out: string[] = [];
  for (const e of catalog.exercises) {
    if (e.media != null) out.push(e.media);
    if (out.length >= count) break;
  }
  return out;
}

const PROBES: Probe[] = firstMediaKeys(3).flatMap((key) => {
  const rows: Probe[] = [];
  const thumb = mediaUrl(key, 'thumb');
  const gif = mediaUrl(key, 'gif');
  if (thumb) rows.push({ key, kind: 'thumb', url: thumb });
  if (gif) rows.push({ key, kind: 'gif', url: gif });
  return rows;
});

/**
 * Dev-only media diagnostic (I-007, `__DEV__` only, from Réglages › À propos ›
 * Outils dev): shows the base URLs in use, the first catalogue media keys
 * with their resolved URLs, and the prefetch result of each (ok / error +
 * detail) so the user can report what the phone actually loads.
 */
export default function DevMedia() {
  const [results, setResults] = useState<ProbeResult[]>(() =>
    PROBES.map((p) => ({ ...p, state: 'pending' as const, detail: '…' })),
  );
  const run = useCallback(async () => {
    setResults(PROBES.map((p) => ({ ...p, state: 'pending' as const, detail: '…' })));
    for (const p of PROBES) {
      try {
        const ok = await Image.prefetch(p.url, { cachePolicy: 'disk' });
        setResults((prev) =>
          prev.map((r) => (r.url === p.url ? { ...r, state: ok ? 'ok' : 'error', detail: ok ? 'prefetch ok' : 'prefetch false' } : r)),
        );
      } catch (e) {
        const detail = e instanceof Error ? e.message : 'unknown error';
        setResults((prev) => prev.map((r) => (r.url === p.url ? { ...r, state: 'error', detail } : r)));
      }
    }
  }, []);
  useEffect(() => {
    let cancelled = false;
    void (async () => {
      for (const p of PROBES) {
        let next: ProbeResult;
        try {
          const ok = await Image.prefetch(p.url, { cachePolicy: 'disk' });
          next = { ...p, state: ok ? 'ok' : 'error', detail: ok ? 'prefetch ok' : 'prefetch false' };
        } catch (e) {
          next = { ...p, state: 'error', detail: e instanceof Error ? e.message : 'unknown error' };
        }
        if (!cancelled) setResults((prev) => prev.map((r) => (r.url === p.url ? next : r)));
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);
  if (!__DEV__) return null;

  return (
    <Screen title="Médias" fixed={false}>
      <Card>
        <Text variant="headline">Base URL</Text>
        <Text variant="caption" tone="t3">fedb : {fedbBaseUrl()}</Text>
        <Text variant="caption" tone="t3">gv : {gvBaseUrl()}</Text>
      </Card>
      {results.map((r) => (
        <Card key={r.url}>
          <Text variant="headline">
            {r.key} · {r.kind}
          </Text>
          <Text variant="caption" tone="t3">
            {r.url}
          </Text>
          <Text variant="body" tone={r.state === 'ok' ? 'success' : r.state === 'error' ? 'fail' : 't2'}>
            {r.state === 'pending' ? '…' : r.state === 'ok' ? `ok — ${r.detail}` : `erreur — ${r.detail}`}
          </Text>
        </Card>
      ))}
      <View style={styles.actions}>
        <Button title="Relancer le test" variant="secondary" onPress={() => void run()} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  actions: { flexDirection: 'row', gap: space.sm, flexWrap: 'wrap', alignItems: 'center' },
});
