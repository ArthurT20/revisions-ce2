// Stockage de l'état de l'application.
// Étape 1 : sur l'appareil (localStorage).
// Étape 2 : une implémentation Supabase respectera la même interface,
// pour synchroniser téléphone et ordinateur sans toucher aux écrans.

import { defaultState, normalizeState } from '../domain/defaults';
import type { AppState } from '../domain/types';

export interface Store {
  load(): AppState;
  save(state: AppState): void;
}

const KEY = 'revisions-ce2:v1';

export class LocalStore implements Store {
  load(): AppState {
    try {
      const raw = localStorage.getItem(KEY);
      return raw ? normalizeState(JSON.parse(raw)) : defaultState();
    } catch {
      return defaultState();
    }
  }

  save(state: AppState): void {
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
    } catch {
      // Stockage plein ou indisponible (navigation privée) : on continue en mémoire.
    }
  }
}
