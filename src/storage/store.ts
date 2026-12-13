// Stockage de l'état de l'application.
// Étape 1 : sur l'appareil (localStorage).
// Étape 2 : une implémentation Supabase respectera la même interface,
// pour synchroniser téléphone et ordinateur sans toucher aux écrans.

import { defaultState } from '../domain/defaults';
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
      if (!raw) return defaultState();
      const parsed = JSON.parse(raw) as Partial<AppState>;
      const base = defaultState();
      // Fusion prudente : un champ ajouté dans une version future reçoit sa valeur par défaut.
      return {
        ...base,
        ...parsed,
        settings: {
          ...base.settings,
          ...parsed.settings,
          general: { ...base.settings.general, ...parsed.settings?.general },
          maths: { ...base.settings.maths, ...parsed.settings?.maths },
        },
        records: { ...base.records, ...parsed.records },
        resets: { ...base.resets, ...parsed.resets },
        version: 1,
      };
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
