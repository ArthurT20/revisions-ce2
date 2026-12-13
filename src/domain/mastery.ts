// Niveaux de maîtrise et tirage adaptatif (principe des boîtes de Leitner).
//
// Règles (voir spécifications, section "Apprentissage adaptatif") :
// - Nouveau : jamais posé.
// - À retravailler : raté, ou répondu trop lentement.
// - En cours : 2 bonnes réponses de suite.
// - Maîtrisé : 3 bonnes réponses rapides, sur au moins 2 jours différents.
// Une erreur sur un fait maîtrisé le renvoie à "À retravailler".

import type { Level, Mastery } from './types';

/** Part approximative des questions tirées dans chaque niveau. */
export const LEVEL_WEIGHTS: Record<Level, number> = {
  new: 10,
  weak: 55,
  learning: 25,
  mastered: 10,
};

export const FAST_TO_MASTER = 3;
export const DAYS_TO_MASTER = 2;

export function emptyMastery(): Mastery {
  return {
    level: 'new',
    correctInARow: 0,
    fastCount: 0,
    fastDays: [],
    errors: 0,
    seen: 0,
    lastSeen: null,
  };
}

export interface AnswerResult {
  correct: boolean;
  /** La réponse est arrivée avant la fin du chrono (toujours vrai sans chrono). */
  inTime: boolean;
  /** La réponse est assez rapide pour compter vers "Maîtrisé". */
  fast: boolean;
  day: string; // AAAA-MM-JJ
  at: string; // ISO
}

/** Met à jour la maîtrise d'un fait après une réponse. Fonction pure. */
export function updateMastery(prev: Mastery | undefined, r: AnswerResult): Mastery {
  const m: Mastery = prev ? { ...prev, fastDays: [...prev.fastDays] } : emptyMastery();
  m.seen += 1;
  m.lastSeen = r.at;

  if (!r.correct || !r.inTime) {
    m.errors += r.correct ? 0 : 1;
    m.correctInARow = 0;
    m.level = 'weak';
    return m;
  }

  m.correctInARow += 1;
  if (r.fast) {
    m.fastCount += 1;
    if (!m.fastDays.includes(r.day)) m.fastDays.push(r.day);
  }

  if (m.fastCount >= FAST_TO_MASTER && m.fastDays.length >= DAYS_TO_MASTER) {
    m.level = 'mastered';
  } else if (m.level !== 'mastered' && m.correctInARow >= 2) {
    m.level = 'learning';
  }
  // Sinon le niveau ne change pas (ex. une seule bonne réponse après une erreur).
  return m;
}

/**
 * Tire le prochain fait à poser.
 * On choisit d'abord un niveau selon LEVEL_WEIGHTS (parmi les niveaux non vides),
 * puis un fait au hasard dans ce niveau, en évitant de reposer le même deux fois de suite.
 */
export function pickNext(
  ids: string[],
  mastery: Record<string, Mastery>,
  previousId: string | null,
  random: () => number = Math.random,
): string {
  if (ids.length === 0) throw new Error('Aucune question active');
  const pool = ids.length > 1 ? ids.filter((id) => id !== previousId) : ids;

  const buckets: Record<Level, string[]> = { new: [], weak: [], learning: [], mastered: [] };
  for (const id of pool) buckets[mastery[id]?.level ?? 'new'].push(id);

  const levels = (Object.keys(buckets) as Level[]).filter((l) => buckets[l].length > 0);
  const total = levels.reduce((sum, l) => sum + LEVEL_WEIGHTS[l], 0);
  let roll = random() * total;
  let chosen = levels[levels.length - 1];
  for (const l of levels) {
    roll -= LEVEL_WEIGHTS[l];
    if (roll < 0) {
      chosen = l;
      break;
    }
  }
  const bucket = buckets[chosen];
  return bucket[Math.floor(random() * bucket.length)];
}
