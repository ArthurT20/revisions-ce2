import { DEFAULT_FEMININES, DEFAULT_INVARIABLES, DEFAULT_PLURALS } from './content';
import type { AppState } from './types';

/** État de départ, avant la première configuration par le parent. */
export function defaultState(): AppState {
  return {
    version: 1,
    settings: {
      childName: '',
      parentCode: '',
      general: { minutesPerSeries: 5, weeklyCapMinutes: 90, streakTarget: 10 },
      maths: {
        chronoOn: true,
        chronoSeconds: 5,
        tablesOn: true,
        tables: [2, 3, 4, 5, 6],
        // Nouveaux exercices désactivés par défaut : le parent les active quand il le souhaite.
        mental: { on: false, types: ['c100', 'doubles', 'moities'], max: 100 },
        conversions: { on: false, units: ['m-cm', 'h-min'] },
        clock: { on: false, precision: 'quarts', seconds: 10 },
      },
      francais: {
        chronoOn: true,
        chronoSeconds: 15,
        conjugation: { on: true, tenses: ['present'], verbs: ['aller', 'prendre', 'vouloir', 'pouvoir', 'faire'], custom: {} },
        invariables: { on: true, words: [...DEFAULT_INVARIABLES] },
        accords: { on: true, plural: true, feminine: true, plurals: [...DEFAULT_PLURALS], feminines: [...DEFAULT_FEMININES] },
      },
      anglais: {
        chronoOn: true,
        chronoSeconds: 15,
        themes: ['nombres', 'couleurs', 'jours', 'animaux'],
        extraWords: [],
        removed: [],
        caseTolerant: true,
      },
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

type Plain = Record<string, unknown>;
const isPlain = (v: unknown): v is Plain => typeof v === 'object' && v !== null && !Array.isArray(v);

/** Complète un objet avec les valeurs par défaut manquantes (les tableaux ne sont pas fusionnés). */
function withDefaults<T>(base: T, value: unknown): T {
  if (!isPlain(base) || !isPlain(value)) return (value === undefined ? base : value) as T;
  const out: Plain = { ...base };
  for (const [k, v] of Object.entries(value)) out[k] = k in base ? withDefaults((base as Plain)[k], v) : v;
  return out as T;
}

/**
 * Remet un état venant du stockage ou d'un autre appareil au format actuel :
 * un réglage ajouté dans une nouvelle version reçoit sa valeur par défaut.
 * Exception : mastery et custom sont des dictionnaires libres, gardés tels quels.
 */
export function normalizeState(raw: unknown): AppState {
  const base = defaultState();
  const s = withDefaults(base, raw);
  return { ...s, version: 1, mastery: (isPlain(raw) && isPlain(raw.mastery) ? raw.mastery : {}) as AppState['mastery'] };
}
