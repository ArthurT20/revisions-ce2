// Formulaire "nouveau mot de passe" (changement ou récupération).

import { useState } from 'react';
import { friendlyError } from '../storage/remote';

export function PasswordForm({ onSubmit, submitLabel, onCancel }: {
  onSubmit: (password: string) => Promise<void>;
  submitLabel: string;
  onCancel?: () => void;
}) {
  const [pw, setPw] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const tooShort = pw.length > 0 && pw.length < 8;
  const mismatch = confirm.length > 0 && pw !== confirm;
  const valid = pw.length >= 8 && pw === confirm;

  return (
    <form
      className="form"
      onSubmit={async (e) => {
        e.preventDefault();
        if (!valid || busy) return;
        setBusy(true);
        setError(null);
        try {
          await onSubmit(pw);
        } catch (err) {
          setError(friendlyError(err));
        } finally {
          setBusy(false);
        }
      }}
    >
      <label>
        Nouveau mot de passe (8 caractères minimum)
        <input type="password" value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="new-password" />
      </label>
      <label>
        Confirmer le mot de passe
        <input type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)} autoComplete="new-password" />
      </label>
      {tooShort && <p className="error-text">Au moins 8 caractères.</p>}
      {mismatch && !tooShort && <p className="error-text">Les deux mots de passe ne sont pas identiques.</p>}
      {error && <p className="error-text" role="alert">{error}</p>}
      <button type="submit" className="btn btn--primary" disabled={!valid || busy}>{busy ? 'Un instant…' : submitLabel}</button>
      {onCancel && <button type="button" className="link-btn" onClick={onCancel}>Annuler</button>}
    </form>
  );
}
