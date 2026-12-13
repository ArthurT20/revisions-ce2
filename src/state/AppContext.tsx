// État global : chargé depuis l'appareil au démarrage, sauvegardé à chaque changement,
// et synchronisé avec le compte famille (Supabase) quand un compte est connecté.
//
// Synchronisation :
// - au démarrage, au retour sur l'application et au retour du réseau ;
// - 1,5 s après chaque changement (réponse, retrait de minutes, réglage).
// Chaque synchronisation lit la version en ligne, la fusionne avec celle de l'appareil
// (voir domain/merge.ts), puis envoie le résultat : rien n'est perdu si deux appareils
// ont joué hors ligne.

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { mergeStates, sameData } from '../domain/merge';
import { normalizeState } from '../domain/defaults';
import type { AppState } from '../domain/types';
import type { Store } from '../storage/store';
import { friendlyError } from '../storage/remote';
import type { Account, Remote, SignUpResult } from '../storage/remote';

export type SyncStatus = 'local-only' | 'signed-out' | 'syncing' | 'synced' | 'offline' | 'error';

interface AppContextValue {
  state: AppState;
  /** Applique une modification (fonction pure) puis sauvegarde. */
  update: (fn: (s: AppState) => AppState) => void;
  account: Account | null;
  /** Vrai tant que la session du compte n'a pas encore été vérifiée au démarrage. */
  checkingAccount: boolean;
  sync: { status: SyncStatus; lastSyncedAt: number | null; error: string | null };
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string) => Promise<SignUpResult>;
  signOut: () => Promise<void>;
  useLocalOnly: () => void;
  syncNow: () => Promise<void>;
  requestPasswordReset: (email: string) => Promise<void>;
  changePassword: (newPassword: string) => Promise<void>;
  /** Vrai quand l'application a été ouverte depuis le lien "mot de passe oublié". */
  recoveringPassword: boolean;
  finishRecovery: () => void;
}

const Ctx = createContext<AppContextValue | null>(null);
const LOCAL_ONLY_KEY = 'revisions-ce2:local-only';
const PUSH_DELAY_MS = 1500;

function readLocalOnly(): boolean {
  try {
    return localStorage.getItem(LOCAL_ONLY_KEY) === '1';
  } catch {
    return false;
  }
}

export function AppProvider({ store, remote, children }: { store: Store; remote: Remote; children: ReactNode }) {
  const [state, setState] = useState<AppState>(() => store.load());
  const [account, setAccount] = useState<Account | null>(null);
  const [checkingAccount, setChecking] = useState(true);
  const [localOnly, setLocalOnly] = useState(readLocalOnly);
  const [sync, setSync] = useState<AppContextValue['sync']>({ status: 'signed-out', lastSyncedAt: null, error: null });
  const [recoveringPassword, setRecovering] = useState(false);

  const stateRef = useRef(state);
  stateRef.current = state;
  const accountRef = useRef(account);
  accountRef.current = account;
  const syncing = useRef<Promise<void> | null>(null);
  const lastSynced = useRef<string>('');

  // Sauvegarde sur l'appareil à chaque changement.
  useEffect(() => {
    store.save(state);
  }, [state, store]);

  const update = useCallback((fn: (s: AppState) => AppState) => {
    setState((s) => {
      const next = fn(s);
      // Les réglages modifiés sont datés : à la fusion, la version la plus récente gagne.
      if (next.settings !== s.settings) return { ...next, settingsUpdatedAt: new Date().toISOString() };
      return next;
    });
  }, []);

  const runSync = useCallback(async () => {
    const acc = accountRef.current;
    if (!acc) return;
    if (!navigator.onLine) {
      setSync((x) => ({ ...x, status: 'offline' }));
      return;
    }
    setSync((x) => ({ ...x, status: 'syncing', error: null }));
    try {
      const pulled = await remote.pull(acc.id);
      const remoteState = pulled ? normalizeState(pulled) : null;
      const local = stateRef.current;
      const merged = remoteState ? mergeStates(local, remoteState) : local;
      if (!sameData(merged, local)) {
        stateRef.current = merged;
        setState(merged);
      }
      if (!remoteState || !sameData(merged, remoteState)) await remote.push(acc.id, merged);
      lastSynced.current = JSON.stringify(merged);
      setSync({ status: 'synced', lastSyncedAt: Date.now(), error: null });
    } catch (e) {
      const message = friendlyError(e);
      setSync((x) => ({ ...x, status: navigator.onLine ? 'error' : 'offline', error: message }));
    }
  }, [remote]);

  const syncNow = useCallback(async () => {
    // Une seule synchronisation à la fois ; une demande pendant l'envoi relance après.
    while (syncing.current) await syncing.current;
    syncing.current = runSync().finally(() => {
      syncing.current = null;
    });
    await syncing.current;
  }, [runSync]);

  // Ouverture depuis le lien "mot de passe oublié" : on demande un nouveau mot de passe.
  useEffect(() => remote.onPasswordRecovery(() => setRecovering(true)), [remote]);

  // Au démarrage : retrouver la session du compte famille.
  useEffect(() => {
    let cancelled = false;
    remote
      .currentAccount()
      .then((acc) => {
        if (cancelled) return;
        setAccount(acc);
        accountRef.current = acc;
        if (acc) void syncNow();
      })
      .catch(() => undefined)
      .finally(() => !cancelled && setChecking(false));
    return () => {
      cancelled = true;
    };
  }, [remote, syncNow]);

  // Envoi automatique peu après chaque changement.
  useEffect(() => {
    if (!account) return;
    if (JSON.stringify(state) === lastSynced.current) return;
    const t = setTimeout(() => void syncNow(), PUSH_DELAY_MS);
    return () => clearTimeout(t);
  }, [state, account, syncNow]);

  // Retour sur l'application ou retour du réseau.
  useEffect(() => {
    const onVisible = () => document.visibilityState === 'visible' && void syncNow();
    const onOnline = () => void syncNow();
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('online', onOnline);
    return () => {
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('online', onOnline);
    };
  }, [syncNow]);

  const signIn = useCallback(
    async (email: string, password: string) => {
      const acc = await remote.signIn(email.trim(), password);
      setAccount(acc);
      accountRef.current = acc;
      await syncNow();
    },
    [remote, syncNow],
  );

  const signUp = useCallback(
    async (email: string, password: string) => {
      const res = await remote.signUp(email.trim(), password);
      if (res.status === 'signed-in') {
        const acc = await remote.currentAccount();
        setAccount(acc);
        accountRef.current = acc;
        await syncNow();
      }
      return res;
    },
    [remote, syncNow],
  );

  const signOut = useCallback(async () => {
    await syncNow();
    await remote.signOut();
    setAccount(null);
    accountRef.current = null;
    setSync({ status: 'signed-out', lastSyncedAt: null, error: null });
  }, [remote, syncNow]);

  const requestPasswordReset = useCallback((email: string) => remote.requestPasswordReset(email.trim()), [remote]);

  const changePassword = useCallback(
    async (newPassword: string) => {
      await remote.changePassword(newPassword);
      // Le lien de récupération connecte le compte : on récupère ses données.
      const acc = await remote.currentAccount();
      if (acc && !accountRef.current) {
        setAccount(acc);
        accountRef.current = acc;
        void syncNow();
      }
    },
    [remote, syncNow],
  );

  const finishRecovery = useCallback(() => setRecovering(false), []);

  const useLocalOnly = useCallback(() => {
    try {
      localStorage.setItem(LOCAL_ONLY_KEY, '1');
    } catch {
      /* rien */
    }
    setLocalOnly(true);
  }, []);

  const status: SyncStatus = account ? sync.status : localOnly ? 'local-only' : 'signed-out';
  const value = useMemo(
    () => ({
      state, update, account, checkingAccount, sync: { ...sync, status }, signIn, signUp, signOut, useLocalOnly, syncNow,
      requestPasswordReset, changePassword, recoveringPassword, finishRecovery,
    }),
    [state, update, account, checkingAccount, sync, status, signIn, signUp, signOut, useLocalOnly, syncNow,
      requestPasswordReset, changePassword, recoveringPassword, finishRecovery],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useApp(): AppContextValue {
  const v = useContext(Ctx);
  if (!v) throw new Error('useApp doit être utilisé dans AppProvider');
  return v;
}
