// Compte famille et sauvegarde en ligne (Supabase).
// L'interface Remote permet de tester la synchronisation sans serveur.

import { createClient } from '@supabase/supabase-js';
import type { SupabaseClient } from '@supabase/supabase-js';
import { SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL } from '../config';
import type { AppState } from '../domain/types';

export interface Account {
  id: string;
  email: string;
}

export type SignUpResult = { status: 'signed-in' } | { status: 'confirm-email' };

export interface Remote {
  currentAccount(): Promise<Account | null>;
  signIn(email: string, password: string): Promise<Account>;
  signUp(email: string, password: string): Promise<SignUpResult>;
  signOut(): Promise<void>;
  /** Envoie un e-mail avec un lien pour choisir un nouveau mot de passe. */
  requestPasswordReset(email: string): Promise<void>;
  /** Change le mot de passe du compte connecté. */
  changePassword(newPassword: string): Promise<void>;
  /** Prévient quand l'application est ouverte depuis le lien "mot de passe oublié". */
  onPasswordRecovery(cb: () => void): () => void;
  pull(accountId: string): Promise<AppState | null>;
  push(accountId: string, state: AppState): Promise<void>;
}

/** Traduit les erreurs de Supabase en messages compréhensibles. */
export function friendlyError(e: unknown): string {
  const msg = e instanceof Error ? e.message : String(e);
  if (/signups? (not allowed|are disabled)|signup_disabled/i.test(msg)) return 'Les inscriptions sont fermées : demandez à la personne qui gère l’application de créer votre compte.';
  if (/invalid login credentials/i.test(msg)) return 'E-mail ou mot de passe incorrect.';
  if (/email not confirmed/i.test(msg)) return 'Confirmez d’abord votre adresse avec le lien reçu par e-mail.';
  if (/already registered|already exists/i.test(msg)) return 'Un compte existe déjà avec cet e-mail : connectez-vous.';
  if (/password/i.test(msg) && /(6|characters|short|weak)/i.test(msg)) return 'Mot de passe trop court ou trop simple (au moins 8 caractères).';
  if (/fetch|network|failed to fetch/i.test(msg)) return 'Pas de connexion internet.';
  if (/rate limit/i.test(msg)) return 'Trop d’essais, réessayez dans quelques minutes.';
  if (/same.*password|different from the old/i.test(msg)) return 'Choisissez un mot de passe différent de l’ancien.';
  if (/reauthentication/i.test(msg)) return 'Pour des raisons de sécurité, déconnectez-vous puis utilisez « Mot de passe oublié ».';
  if (/permission denied|42501/i.test(msg)) return 'La base refuse l’accès : vérifiez que le script supabase/schema.sql a bien été exécuté en entier.';
  return msg;
}

export class SupabaseRemote implements Remote {
  private client: SupabaseClient;
  private recoveryPending = false;
  private recoveryListeners = new Set<() => void>();

  constructor() {
    // Le lien "mot de passe oublié" ouvre l'application avec "type=recovery" dans l'adresse.
    // On le repère tout de suite : Supabase peut signaler l'événement avant que l'écran ne l'écoute.
    if (typeof window !== 'undefined' && /type=recovery/.test(window.location.hash + window.location.search)) {
      this.recoveryPending = true;
    }
    this.client = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
      auth: { persistSession: true, autoRefreshToken: true, storageKey: 'revisions-ce2:auth' },
    });
    this.client.auth.onAuthStateChange((event) => {
      if (event !== 'PASSWORD_RECOVERY') return;
      this.recoveryPending = true;
      this.recoveryListeners.forEach((cb) => cb());
    });
  }

  async currentAccount(): Promise<Account | null> {
    const { data } = await this.client.auth.getSession();
    const u = data.session?.user;
    return u ? { id: u.id, email: u.email ?? '' } : null;
  }

  async signIn(email: string, password: string): Promise<Account> {
    const { data, error } = await this.client.auth.signInWithPassword({ email, password });
    if (error) throw error;
    return { id: data.user.id, email: data.user.email ?? email };
  }

  async signUp(email: string, password: string): Promise<SignUpResult> {
    const { data, error } = await this.client.auth.signUp({
      email,
      password,
      options: { emailRedirectTo: window.location.origin },
    });
    if (error) throw error;
    return data.session ? { status: 'signed-in' } : { status: 'confirm-email' };
  }

  async signOut(): Promise<void> {
    await this.client.auth.signOut();
  }

  async requestPasswordReset(email: string): Promise<void> {
    const { error } = await this.client.auth.resetPasswordForEmail(email, { redirectTo: window.location.origin });
    if (error) throw error;
  }

  async changePassword(newPassword: string): Promise<void> {
    const { error } = await this.client.auth.updateUser({ password: newPassword });
    if (error) throw error;
  }

  onPasswordRecovery(cb: () => void): () => void {
    this.recoveryListeners.add(cb);
    if (this.recoveryPending) cb();
    return () => {
      this.recoveryListeners.delete(cb);
    };
  }

  async pull(accountId: string): Promise<AppState | null> {
    const { data, error } = await this.client
      .from('family_state')
      .select('state')
      .eq('user_id', accountId)
      .maybeSingle();
    if (error) throw error;
    return (data?.state as AppState | undefined) ?? null;
  }

  async push(accountId: string, state: AppState): Promise<void> {
    const { error } = await this.client
      .from('family_state')
      .upsert({ user_id: accountId, state, updated_at: new Date().toISOString() });
    if (error) throw error;
  }
}
