// Compteur de série : 10 bonnes réponses d'affilée (dans les temps) = une série gagnée.
// Une erreur ou un dépassement du chrono remet le compteur à 0.
// Le compteur vit uniquement pendant la partie : quitter la partie le remet à 0.

export interface StreakState {
  count: number;
  best: number;
}

export type StreakOutcome =
  | { kind: 'continue'; state: StreakState }
  | { kind: 'won'; state: StreakState }
  | { kind: 'reset'; state: StreakState };

export function applyAnswer(s: StreakState, ok: boolean, target: number): StreakOutcome {
  if (!ok) return { kind: 'reset', state: { count: 0, best: s.best } };
  const count = s.count + 1;
  const best = Math.max(s.best, count);
  if (count >= target) return { kind: 'won', state: { count: 0, best } };
  return { kind: 'continue', state: { count, best } };
}
