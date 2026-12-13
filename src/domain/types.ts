// Types partagés par toute l'application.
// Les données sont stockées sous forme d'un seul objet AppState (voir storage/),
// ce qui permettra de le synchroniser avec Supabase à l'étape 2.

export type Subject = 'maths' | 'francais' | 'anglais';

/** Niveau de maîtrise d'un fait (ex. 6 × 8). */
export type Level = 'new' | 'weak' | 'learning' | 'mastered';

/** Une question à poser, générée à partir du programme actif. */
export interface Fact {
  /** Identifiant stable, ex. "mul:6:8" (table 6, multiplicateur 8). */
  id: string;
  subject: Subject;
  /** Texte affiché, ex. "6 × 8" ou "8 × 6" (sens tiré au hasard). */
  prompt: string;
  /** Réponse attendue. */
  answer: string;
}

/** Historique d'un fait pour le tirage adaptatif. */
export interface Mastery {
  level: Level;
  /** Bonnes réponses d'affilée sur ce fait. */
  correctInARow: number;
  /** Nombre de réponses justes et rapides (sous le seuil "maîtrisé"). */
  fastCount: number;
  /** Jours (AAAA-MM-JJ) où le fait a été répondu juste et vite. */
  fastDays: string[];
  errors: number;
  seen: number;
  lastSeen: string | null;
}

export type LedgerType = 'earn' | 'spend' | 'adjust';

/** Une ligne de la tirelire : gain, dépense ou ajustement par le parent. */
export interface LedgerEntry {
  id: string;
  at: string; // ISO date-heure
  type: LedgerType;
  minutes: number; // positif pour un gain, négatif pour une dépense
  subject?: Subject;
}

export type MentalType = 'c10' | 'c100' | 'doubles' | 'moities' | 'add' | 'sub';
export type ConversionUnit = 'm-cm' | 'km-m' | 'kg-g' | 'h-min';
export type ClockPrecision = 'pile' | 'demi' | 'quarts' | '5min' | 'minute';

export interface MathsSettings {
  chronoOn: boolean;
  chronoSeconds: number;
  /** Tables de multiplication. */
  tablesOn: boolean;
  /** Tables actives, de 1 à 12. */
  tables: number[];
  mental: { on: boolean; types: MentalType[]; max: 20 | 100 | 1000 };
  conversions: { on: boolean; units: ConversionUnit[] };
  /** Lecture de l'heure : précision et chrono propre (plus long). */
  clock: { on: boolean; precision: ClockPrecision; seconds: number };
}

export interface ChronoSettings {
  chronoOn: boolean;
  chronoSeconds: number;
}

/** Formes saisies à la main par le parent pour un verbe absent de la base (6 formes par temps). */
export type CustomForms = Partial<Record<'present' | 'futur' | 'imparfait' | 'passe-compose', string[]>>;

export interface WordPair {
  from: string;
  to: string;
}

export interface FrancaisSettings extends ChronoSettings {
  conjugation: {
    on: boolean;
    tenses: ('present' | 'futur' | 'imparfait' | 'passe-compose')[];
    verbs: string[];
    /** Formes corrigées ou saisies à la main, par verbe. */
    custom: Record<string, CustomForms>;
  };
  invariables: { on: boolean; words: string[] };
  accords: { on: boolean; plural: boolean; feminine: boolean; plurals: WordPair[]; feminines: WordPair[] };
}

export interface EnglishWord {
  theme: string;
  fr: string;
  en: string[];
}

export interface AnglaisSettings extends ChronoSettings {
  themes: string[];
  /** Mots ajoutés par le parent. */
  extraWords: EnglishWord[];
  /** Mots de la liste de départ retirés par le parent (identifiants). */
  removed: string[];
  caseTolerant: boolean;
}

export interface GeneralSettings {
  minutesPerSeries: number;
  weeklyCapMinutes: number;
  /** Nombre de bonnes réponses d'affilée pour gagner (fixé à 10). */
  streakTarget: number;
}

export interface Settings {
  childName: string;
  parentCode: string;
  general: GeneralSettings;
  maths: MathsSettings;
  francais: FrancaisSettings;
  anglais: AnglaisSettings;
}

export interface AppState {
  version: 1;
  settings: Settings;
  /** Date (ISO) de la dernière modification des réglages, pour la synchronisation. */
  settingsUpdatedAt: string;
  /**
   * Dates (ISO) des dernières remises à zéro faites par le parent.
   * À la fusion entre appareils, tout ce qui est antérieur est ignoré.
   */
  resets: { wallet: string; progress: string };
  /** Maîtrise par identifiant de fait. */
  mastery: Record<string, Mastery>;
  ledger: LedgerEntry[];
  /** Meilleure série par matière. */
  records: Record<Subject, number>;
}
