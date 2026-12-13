// Premier lancement (configuration), écran "Qui joue ?" et saisie du code parent.

import { useEffect, useState } from 'react';
import { useApp } from '../state/AppContext';
import { Icons, IconButton, Keypad, Screen } from '../components/ui';
import { friendlyError } from '../storage/remote';
import { PasswordForm } from '../components/PasswordForm';

/** Connexion du compte famille, une seule fois par appareil. */
export function AccountScreen() {
  const { signIn, signUp, useLocalOnly, requestPasswordReset } = useApp();
  const [mode, setMode] = useState<'signin' | 'signup' | 'forgot'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const emailOk = /\S+@\S+\.\S+/.test(email);
  const valid = emailOk && (mode === 'forgot' || password.length >= 8);

  const submit = async () => {
    setBusy(true);
    setError(null);
    setInfo(null);
    try {
      if (mode === 'forgot') {
        await requestPasswordReset(email);
        setInfo(`Si un compte existe pour ${email.trim()}, un e-mail avec un lien vient d’être envoyé. Ouvrez-le sur cet appareil pour choisir un nouveau mot de passe.`);
      } else if (mode === 'signin') {
        await signIn(email, password);
      } else {
        const res = await signUp(email, password);
        if (res.status === 'confirm-email') {
          setInfo(`Un e-mail de confirmation a été envoyé à ${email}. Cliquez sur le lien, puis revenez vous connecter ici.`);
          setMode('signin');
        }
      }
    } catch (e) {
      setError(friendlyError(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen lined>
      <h1 className="title">Compte famille</h1>
      {mode === 'forgot' && <p className="muted">Indiquez l’e-mail du compte : vous recevrez un lien pour choisir un nouveau mot de passe.</p>}
      <p className="muted" hidden={mode === 'forgot'}>
        Le compte garde la progression et la tirelire, et les partage entre le téléphone et l’ordinateur.
        À faire une seule fois par appareil, par un parent.
      </p>
      <div className="segmented" role="tablist">
        <button type="button" role="tab" aria-selected={mode !== 'signup'} className={mode !== 'signup' ? 'on' : ''} onClick={() => setMode('signin')}>Se connecter</button>
        <button type="button" role="tab" aria-selected={mode === 'signup'} className={mode === 'signup' ? 'on' : ''} onClick={() => setMode('signup')}>Créer le compte</button>
      </div>
      <form className="card form" onSubmit={(e) => { e.preventDefault(); if (valid && !busy) void submit(); }}>
        <label>
          E-mail du parent
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" inputMode="email" />
        </label>
        {mode !== 'forgot' && (
          <label>
            Mot de passe (8 caractères minimum)
            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete={mode === 'signin' ? 'current-password' : 'new-password'} />
          </label>
        )}
        {error && <p className="error-text" role="alert">{error}</p>}
        {info && <p className="info-text" role="status">{info}</p>}
        <button type="submit" className="btn btn--primary" disabled={!valid || busy}>
          {busy ? 'Un instant…' : mode === 'signin' ? 'Se connecter' : mode === 'signup' ? 'Créer le compte famille' : 'Recevoir le lien par e-mail'}
        </button>
        {mode === 'signin' && <button type="button" className="link-btn" onClick={() => { setMode('forgot'); setError(null); setInfo(null); }}>Mot de passe oublié ?</button>}
        {mode === 'forgot' && <button type="button" className="link-btn" onClick={() => { setMode('signin'); setError(null); }}>Retour à la connexion</button>}
      </form>
      <button type="button" className="link-btn" onClick={useLocalOnly}>Utiliser sans compte sur cet appareil</button>
    </Screen>
  );
}

/** Ouverture depuis le lien "mot de passe oublié". */
export function NewPasswordScreen() {
  const { changePassword, finishRecovery } = useApp();
  const [done, setDone] = useState(false);
  return (
    <Screen lined>
      <h1 className="title">Nouveau mot de passe</h1>
      {done ? (
        <div className="card stack-sm">
          <p className="info-text" role="status">Mot de passe changé. Utilisez-le désormais pour connecter vos appareils.</p>
          <button type="button" className="btn btn--primary" onClick={finishRecovery}>Continuer</button>
        </div>
      ) : (
        <div className="card">
          <PasswordForm submitLabel="Enregistrer le mot de passe" onSubmit={async (pw) => { await changePassword(pw); setDone(true); }} />
        </div>
      )}
    </Screen>
  );
}

export function Setup({ onDone }: { onDone: () => void }) {
  const { update } = useApp();
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [confirm, setConfirm] = useState('');
  const valid = name.trim().length > 0 && /^\d{4}$/.test(code) && code === confirm;

  return (
    <Screen lined>
      <h1 className="title">Bienvenue !</h1>
      <p className="muted">Quelques réglages avant de commencer. Vous pourrez les changer dans l’espace parent.</p>
      <form
        className="card form"
        onSubmit={(e) => {
          e.preventDefault();
          if (!valid) return;
          update((s) => ({ ...s, settings: { ...s.settings, childName: name.trim(), parentCode: code } }));
          onDone();
        }}
      >
        <label>
          Prénom de l’enfant
          <input value={name} onChange={(e) => setName(e.target.value)} autoComplete="off" maxLength={20} />
        </label>
        <label>
          Code parent (4 chiffres)
          <input value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 4))} inputMode="numeric" type="password" autoComplete="new-password" />
        </label>
        <label>
          Confirmer le code
          <input value={confirm} onChange={(e) => setConfirm(e.target.value.replace(/\D/g, '').slice(0, 4))} inputMode="numeric" type="password" autoComplete="new-password" />
        </label>
        {confirm.length === 4 && code !== confirm && <p className="error-text">Les deux codes ne sont pas identiques.</p>}
        <button type="submit" className="btn btn--primary" disabled={!valid}>Commencer</button>
      </form>
    </Screen>
  );
}

export function WhoPlays({ onChild, onParent }: { onChild: () => void; onParent: () => void }) {
  const { state } = useApp();
  const name = state.settings.childName;
  return (
    <Screen lined>
      <div className="who">
        <h1 className="title title--big">Qui joue ?</h1>
        <div className="who__grid">
          <button type="button" className="who__card who__card--child" onClick={onChild}>
            <span className="who__avatar">{name.charAt(0).toUpperCase()}</span>
            <span className="who__name">{name}</span>
            <span className="muted small">Entrer directement</span>
          </button>
          <button type="button" className="who__card" onClick={onParent}>
            <span className="who__avatar who__avatar--parent">{Icons.lock}</span>
            <span className="who__name">Parent</span>
            <span className="muted small">Code demandé</span>
          </button>
        </div>
      </div>
    </Screen>
  );
}

export function ParentCode({ onOk, onCancel }: { onOk: () => void; onCancel: () => void }) {
  const { state } = useApp();
  const [code, setCode] = useState('');
  const [wrong, setWrong] = useState(false);

  useEffect(() => {
    if (code.length < 4) return;
    if (code === state.settings.parentCode) {
      onOk();
    } else {
      setWrong(true);
      const t = setTimeout(() => setCode(''), 600);
      return () => clearTimeout(t);
    }
  }, [code, state.settings.parentCode, onOk]);

  const add = (d: string) => {
    setWrong(false);
    setCode((c) => (c.length < 4 ? c + d : c));
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (/^\d$/.test(e.key)) add(e.key);
      else if (e.key === 'Backspace') setCode((c) => c.slice(0, -1));
      else if (e.key === 'Escape') onCancel();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onCancel]);

  return (
    <Screen>
      <div className="row">
        <IconButton label="Retour" onClick={onCancel}>{Icons.back}</IconButton>
      </div>
      <div className="center-col">
        <h1 className="title">Code parent</h1>
        <div className={wrong ? 'code-dots code-dots--wrong' : 'code-dots'} aria-label={`${code.length} chiffres sur 4`}>
          {[0, 1, 2, 3].map((i) => (
            <span key={i} className={i < code.length ? 'filled' : ''} />
          ))}
        </div>
        <p className="muted small" aria-live="polite">{wrong ? 'Code incorrect' : ' '}</p>
      </div>
      <div className="grow" />
      <Keypad onDigit={add} onBackspace={() => setCode((c) => c.slice(0, -1))} onOk={() => {}} />
    </Screen>
  );
}
