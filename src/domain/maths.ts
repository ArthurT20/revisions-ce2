// Génération des questions de maths à partir du programme actif.
// Rien n'est écrit en dur : cocher une table dans les réglages suffit.

import type { Fact } from './types';

export const MULTIPLIERS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
export const ALL_TABLES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];

export function multiplicationId(table: number, multiplier: number): string {
  return `mul:${table}:${multiplier}`;
}

/** Tous les identifiants de faits pour les tables actives. */
export function multiplicationIds(tables: number[]): string[] {
  const ids: string[] = [];
  for (const t of [...tables].sort((a, b) => a - b)) {
    for (const m of MULTIPLIERS) ids.push(multiplicationId(t, m));
  }
  return ids;
}

/**
 * Construit la question pour un fait.
 * Le sens (6 × 8 ou 8 × 6) est tiré au hasard pour travailler la commutativité.
 */
export function multiplicationFact(id: string, random: () => number = Math.random): Fact {
  const [, t, m] = id.split(':');
  const table = Number(t);
  const multiplier = Number(m);
  const flip = random() < 0.5;
  const a = flip ? multiplier : table;
  const b = flip ? table : multiplier;
  return {
    id,
    subject: 'maths',
    prompt: `${a} × ${b}`,
    answer: String(table * multiplier),
  };
}

/** Compare la saisie de l'enfant à la réponse attendue (nombres). */
export function isCorrectNumber(input: string, answer: string): boolean {
  const cleaned = input.trim();
  if (cleaned === '') return false;
  return Number(cleaned) === Number(answer);
}
