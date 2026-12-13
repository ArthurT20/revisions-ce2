import type { AppState } from './types';

/** État de départ, avant la première configuration par le parent. */
export function defaultState(): AppState {
  return {
    version: 1,
    settings: {
      childName: '',
      parentCode: '',
      general: { minutesPerSeries: 5, weeklyCapMinutes: 90, streakTarget: 10 },
      maths: { chronoOn: true, chronoSeconds: 5, tables: [2, 3, 4, 5, 6] },
    },
    settingsUpdatedAt: '',
    resets: { wallet: '', progress: '' },
    mastery: {},
    ledger: [],
    records: { maths: 0, francais: 0, anglais: 0 },
  };
}

/** Seuil (en secondes) en dessous duquel une bonne réponse compte comme "rapide". */
export const FAST_SECONDS = { maths: 3, francais: 8, anglais: 8 } as const;
