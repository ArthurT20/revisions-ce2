// État global : chargé depuis le stockage au démarrage, sauvegardé à chaque changement.

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import type { AppState } from '../domain/types';
import type { Store } from '../storage/store';

interface AppContextValue {
  state: AppState;
  /** Applique une modification (fonction pure) puis sauvegarde. */
  update: (fn: (s: AppState) => AppState) => void;
}

const Ctx = createContext<AppContextValue | null>(null);

export function AppProvider({ store, children }: { store: Store; children: ReactNode }) {
  const [state, setState] = useState<AppState>(() => store.load());
  const storeRef = useRef(store);

  useEffect(() => {
    storeRef.current.save(state);
  }, [state]);

  const update = useCallback((fn: (s: AppState) => AppState) => setState((s) => fn(s)), []);
  const value = useMemo(() => ({ state, update }), [state, update]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useApp(): AppContextValue {
  const v = useContext(Ctx);
  if (!v) throw new Error('useApp doit être utilisé dans AppProvider');
  return v;
}
