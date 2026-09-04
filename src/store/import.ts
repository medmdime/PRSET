// CSV import UI state (ticket T-071 §5). Non-persisted zustand store so the
// Réglages › Données row and onboarding can show progress while the runner
// (a screen-independent promise) does the work.

import { create } from 'zustand';

import type { ImportSource } from '@/domain/enums';
import type { MappingDecision, MappingDecisions, ParseResult } from '@/import/types';

export type ImportStatus = 'idle' | 'parsing' | 'mapping' | 'importing' | 'done' | 'error';

interface ImportState {
  status: ImportStatus;
  source: ImportSource | null;
  fileName: string | null;
  /** CSV line count captured when the file is picked (for the PARSING state). */
  rowCount: number | null;
  parsed: ParseResult | null;
  decisions: MappingDecisions;
  /** Where "Continuer" goes (onboarding backup step); null → back. */
  returnTo: string | null;
  done: number;
  total: number;
  imported: number;
  skipped: number;
  error: string | null;
  beginParsing: (source: ImportSource, fileName: string, returnTo: string | null, rowCount?: number | null) => void;
  setParsed: (parsed: ParseResult) => void;
  setDecisions: (decisions: MappingDecisions) => void;
  setDecision: (name: string, decision: MappingDecision) => void;
  beginImport: (total: number) => void;
  setProgress: (done: number, total: number) => void;
  setDone: (imported: number, skipped: number) => void;
  setError: (error: string) => void;
  reset: () => void;
}

const initial = {
  status: 'idle' as ImportStatus,
  source: null as ImportSource | null,
  fileName: null as string | null,
  rowCount: null as number | null,
  parsed: null as ParseResult | null,
  decisions: {} as MappingDecisions,
  returnTo: null as string | null,
  done: 0,
  total: 0,
  imported: 0,
  skipped: 0,
  error: null as string | null,
};

export const useImportStore = create<ImportState>()((set) => ({
  ...initial,
  beginParsing: (source, fileName, returnTo, rowCount) =>
    set({ ...initial, status: 'parsing', source, fileName, returnTo, rowCount: rowCount ?? null }),
  setParsed: (parsed) => set({ status: 'mapping', parsed }),
  setDecisions: (decisions) => set({ decisions }),
  setDecision: (name, decision) => set((s) => ({ decisions: { ...s.decisions, [name]: decision } })),
  beginImport: (total) => set({ status: 'importing', done: 0, total }),
  setProgress: (done, total) => set({ done, total }),
  setDone: (imported, skipped) => set({ status: 'done', imported, skipped }),
  setError: (error) => set({ status: 'error', error }),
  reset: () => set({ ...initial }),
}));
