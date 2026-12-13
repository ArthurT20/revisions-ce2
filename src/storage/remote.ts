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
  pull(accountId: string): Promise<AppState | null>;
  push(accountId: string, state: AppState): Promise<void>;
}

/** Traduit les erreurs de Supabase en messages compréhensibles. */
export function friendlyError(e: unknown): string {
  const msg = e instanceof Error ? e.message : String(e);
  if (/invalid login credentials/i.test(msg)) return 'E-mail ou mot de passe incorrect.';
  if (/email not confirmed/i.test(msg)) return 'Confirmez d’abord votre adresse avec le lien reçu par e-mail.';
  if (/already registered|already exists/i.test(msg)) return 'Un compte existe déjà avec cet e-mail : connectez-vous.';
  if (/password/i.test(msg) && /(6|characters|short|weak)/i.test(msg)) return 'Mot de passe trop court ou trop simple (au moins 8 caractères).';
  if (/fetch|network|failed to fetch/i.test(msg)) return 'Pas de connexion internet.';
  if (/rate limit/i.test(msg)) return 'Trop d’essais, réessayez dans quelques minutes.';
  if (/permission denied|42501/i.test(msg)) return 'La base refuse l’accès : vérifiez que le script supabase/schema.sql a bien été exécuté en entier.';
  return msg;
}

export class SupabaseRemote implements Remote {
  private client: SupabaseClient;

  constructor() {
    this.client = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
      auth: { persistSession: true, autoRefreshToken: true, storageKey: 'revisions-ce2:auth' },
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
