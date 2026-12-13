// Remise à zéro par le parent.

import type { AppState } from './types';

export interface ResetChoice {
  /** Solde et historique de la tirelire. */
  wallet: boolean;
  /** Niveaux de maîtrise et meilleures séries. */
  progress: boolean;
}

export function resetState(s: AppState, choice: ResetChoice, now: Date): AppState {
  const at = now.toISOString();
  return {
    ...s,
    ledger: choice.wallet ? [] : s.ledger,
    mastery: choice.progress ? {} : s.mastery,
    records: choice.progress ? { maths: 0, francais: 0, anglais: 0 } : s.records,
    resets: {
      wallet: choice.wallet ? at : s.resets.wallet,
      progress: choice.progress ? at : s.resets.progress,
    },
  };
}
