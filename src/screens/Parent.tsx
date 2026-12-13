// Espace parent : tirelire (retrait des minutes utilisées), semaine, progression,
// et réglages (général + maths). Français et anglais arrivent à l'étape 3.

import { useEffect, useState } from 'react';
import { useApp } from '../state/AppContext';
import type { SyncStatus } from '../state/AppContext';
import { formatMinutes } from '../domain/dates';
import { ALL_TABLES, MULTIPLIERS, multiplicationId } from '../domain/maths';
import { PRONOUN_VARIANTS, TENSE_LABELS } from '../domain/conjugation';
import { THEME_LABELS } from '../domain/content';
import type { Theme } from '../domain/content';
import { describeId, englishWords, questionIds, subjectOf } from '../domain/questions';
import type { Subject } from '../domain/types';
import type { AppState, Level } from '../domain/types';
import { adjustEntry, balance, earnedThisWeek, spendEntry } from '../domain/wallet';
import { resetState } from '../domain/reset';
import { Icons, IconButton, Screen, Stepper, Switch } from '../components/ui';
import { PasswordForm } from '../components/PasswordForm';

const LEVEL_COLORS: Record<Level, string> = {
  mastered: '#2E9E6E',
  learning: '#F2C94C',
  weak: '#D64545',
  new: '#D9DEEA',
};
const LEVEL_LABELS: Record<Level, string> = {
  mastered: 'Maîtrisé',
  learning: 'En cours',
  weak: 'À retravailler',
  new: 'Jamais vu',
};


function syncLabel(status: SyncStatus, lastSyncedAt: number | null, now: number): string {
  switch (status) {
    case 'syncing': return 'Synchronisation…';
    case 'offline': return 'Hors ligne : synchro au retour du réseau';
    case 'error': return 'Synchro impossible pour l’instant';
    case 'local-only': return 'Sans compte : données sur cet appareil uniquement';
    case 'signed-out': return 'Non connecté';
    case 'synced': {
      if (!lastSyncedAt) return 'Synchronisé';
      const min = Math.floor((now - lastSyncedAt) / 60000);
      return min < 1 ? 'Synchronisé à l’instant' : `Synchronisé il y a ${min} min`;
    }
  }
}

const SYNC_COLORS: Record<SyncStatus, string> = {
  synced: '#2E9E6E', syncing: '#F2C94C', offline: '#8A93A6', error: '#D64545', 'local-only': '#8A93A6', 'signed-out': '#8A93A6',
};

function useNow(intervalMs: number): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), intervalMs);
    return () => clearInterval(t);
  }, [intervalMs]);
  return now;
}

export function SyncBadge() {
  const { sync } = useApp();
  const now = useNow(30000);
  return (
    <div className="muted small" role="status">
      <i className="sync-dot" style={{ background: SYNC_COLORS[sync.status] }} />
      {syncLabel(sync.status, sync.lastSyncedAt, now)}
    </div>
  );
}

function AccountSection() {
  const { account, sync, syncNow, signOut, changePassword } = useApp();
  const [editingPw, setEditingPw] = useState(false);
  const [pwChanged, setPwChanged] = useState(false);
  return (
    <section className="card stack-xs">
      <h2 className="label">Compte famille</h2>
      {account ? (
        <>
          <div className="list-row">
            <span className="list-row__text"><strong>{account.email}</strong><SyncBadge /></span>
          </div>
          {sync.error && <p className="error-text">{sync.error}</p>}
          <div className="account-actions">
            <button type="button" className="btn btn--small" onClick={() => void syncNow()}>Synchroniser</button>
            <button type="button" className="btn btn--small" onClick={() => { setEditingPw(true); setPwChanged(false); }}>Changer le mot de passe</button>
            <button type="button" className="btn btn--small" onClick={() => void signOut()}>Se déconnecter</button>
          </div>
          {pwChanged && <p className="info-text" role="status">Mot de passe changé. Les autres appareils restent connectés.</p>}
          {editingPw && (
            <PasswordForm
              submitLabel="Enregistrer le mot de passe"
              onCancel={() => setEditingPw(false)}
              onSubmit={async (pw) => { await changePassword(pw); setEditingPw(false); setPwChanged(true); }}
            />
          )}
        </>
      ) : (
        <>
          <SyncBadge />
          <p className="muted small">Pour partager la progression entre plusieurs appareils, connectez un compte famille.</p>
          <button type="button" className="btn btn--small" onClick={() => { try { localStorage.removeItem('revisions-ce2:local-only'); } catch { /* rien */ } window.location.reload(); }}>Connecter un compte famille</button>
        </>
      )}
    </section>
  );
}

function ResetSection() {
  const { state, update } = useApp();
  const [wallet, setWallet] = useState(true);
  const [progress, setProgress] = useState(true);
  const [confirming, setConfirming] = useState(false);
  const [code, setCode] = useState('');
  const [done, setDone] = useState<string | null>(null);
  const wrongCode = code.length === 4 && code !== state.settings.parentCode;
  const what = [wallet && 'la tirelire (solde et historique)', progress && 'la progression (niveaux et records)'].filter(Boolean).join(' et ');

  return (
    <section className="card stack-sm">
      <h2 className="label">Remettre à zéro</h2>
      <label className="check-row">
        <input type="checkbox" checked={wallet} onChange={(e) => { setWallet(e.target.checked); setDone(null); }} />
        <span><strong>Tirelire</strong><span className="muted small">Solde, minutes gagnées de la semaine et historique</span></span>
      </label>
      <label className="check-row">
        <input type="checkbox" checked={progress} onChange={(e) => { setProgress(e.target.checked); setDone(null); }} />
        <span><strong>Progression</strong><span className="muted small">Calculs maîtrisés ou à retravailler, meilleures séries</span></span>
      </label>
      <p className="muted small">Le prénom, le code parent et les réglages sont conservés. La remise à zéro s’applique à tous les appareils du compte.</p>
      {done && <p className="info-text" role="status">{done}</p>}
      {!confirming ? (
        <button type="button" className="btn btn--danger" disabled={!wallet && !progress} onClick={() => { setConfirming(true); setCode(''); setDone(null); }}>
          Remettre à zéro…
        </button>
      ) : (
        <form className="confirm-box" onSubmit={(e) => {
          e.preventDefault();
          if (code !== state.settings.parentCode) return;
          update((s) => resetState(s, { wallet, progress }, new Date()));
          setConfirming(false);
          setCode('');
          setDone('C’est fait : ' + what + (wallet && progress ? ' ont' : ' a') + ' été remis à zéro.');
        }}>
          <p><strong>Effacer {what}{'\u202f'}?</strong> Cette action est définitive.</p>
          <label className="list-row__text">Tapez votre code parent pour confirmer
            <input className="code-input" value={code} inputMode="numeric" type="password" autoComplete="off" autoFocus
              onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 4))} />
          </label>
          {wrongCode && <p className="error-text">Code incorrect.</p>}
          <div className="account-actions">
            <button type="submit" className="btn btn--danger" disabled={code !== state.settings.parentCode}>Confirmer la remise à zéro</button>
            <button type="button" className="btn btn--small" onClick={() => setConfirming(false)}>Annuler</button>
          </div>
        </form>
      )}
    </section>
  );
}

export function ParentHome({ onSettings, onSwitchProfile }: { onSettings: () => void; onSwitchProfile: () => void }) {
  const { state, update } = useApp();
  const now = new Date();
  const bal = balance(state.ledger);
  const [amount, setAmount] = useState(5);
  const wins = state.ledger.filter((e) => e.type === 'earn' && new Date(e.at) >= new Date(now.getTime() - 7 * 864e5)).length;

  const spend = () => {
    if (amount > bal) return;
    update((s) => ({ ...s, ledger: [...s.ledger, spendEntry(amount, new Date())] }));
  };

  return (
    <Screen>
      <div className="row">
        <h1 className="title">Espace parent</h1>
        <div className="row row--gap">
          <IconButton label="Réglages" onClick={onSettings}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12" /><circle cx="16" cy="6" r="2" /><circle cx="10" cy="12" r="2" /><circle cx="18" cy="18" r="2" /></svg>
          </IconButton>
          <IconButton label="Changer de profil" onClick={onSwitchProfile}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M15 4h4v16h-4M10 8l-4 4 4 4M6 12h10" /></svg>
          </IconButton>
        </div>
      </div>

      <SyncBadge />

      <section className="card card--dashed stack-sm">
        <div className="row">
          <strong>Tirelire de {state.settings.childName}</strong>
          <span className="wallet__amount wallet__amount--sm">{formatMinutes(bal)}</span>
        </div>
        <div className="muted small">Temps utilisé maintenant :</div>
        <div className="chips chips--4">
          {[5, 10, 15, 20].map((m) => (
            <button type="button" key={m} className={amount === m ? 'chip chip--on' : 'chip'} aria-pressed={amount === m} onClick={() => setAmount(m)}>{m}</button>
          ))}
        </div>
        <button type="button" className="btn btn--primary" disabled={amount > bal} onClick={spend}>
          {amount > bal ? 'Solde insuffisant' : `Retirer ${amount} min de la tirelire`}
        </button>
      </section>

      <div className="stats">
        <div className="card"><div className="muted small">Semaine</div><div className="stat">{earnedThisWeek(state.ledger, now)}/{state.settings.general.weeklyCapMinutes}</div></div>
        <div className="card"><div className="muted small">Séries (7 j)</div><div className="stat">{wins}</div></div>
      </div>

      <Progress />

      <History state={state} />
    </Screen>
  );
}

function Cells({ ids, mastery }: { ids: string[]; mastery: AppState['mastery'] }) {
  return (
    <div className="cells">
      {ids.map((id) => {
        const level = mastery[id]?.level ?? 'new';
        return <span key={id} className="cell cell--sm" style={{ background: LEVEL_COLORS[level] }} title={`${describeId(id)} : ${LEVEL_LABELS[level]}`} />;
      })}
    </div>
  );
}

const SUBJECT_TABS: [Subject, string][] = [['maths', 'Maths'], ['francais', 'Français'], ['anglais', 'Anglais']];

function Progress() {
  const { state } = useApp();
  const [tab, setTab] = useState<Subject>('maths');
  const f = state.settings.francais;
  const [tense, setTense] = useState(f.conjugation.tenses[0]);
  const activeTense = f.conjugation.tenses.includes(tense) ? tense : f.conjugation.tenses[0];
  const tables = [...state.settings.maths.tables].sort((a, b) => a - b);
  const ids = questionIds(state, tab);

  const worst = Object.entries(state.mastery)
    .filter(([id, m]) => subjectOf(id) === tab && m.errors > 0)
    .sort((a, b) => b[1].errors - a[1].errors)
    .slice(0, 4)
    .map(([id, m]) => `${describeId(id)} (${m.errors})`);

  const counts = { mastered: 0, learning: 0, weak: 0, new: 0 } as Record<Level, number>;
  for (const id of ids) counts[state.mastery[id]?.level ?? 'new'] += 1;

  return (
    <>
      <section className="card stack-sm">
        <div className="row">
          <h2 className="label">Ce qu’il sait par cœur</h2>
        </div>
        <div className="segmented segmented--3" role="tablist">
          {SUBJECT_TABS.map(([s, label]) => (
            <button key={s} type="button" role="tab" aria-selected={tab === s} className={tab === s ? 'on' : ''} onClick={() => setTab(s)}>{label}</button>
          ))}
        </div>
        <div className="muted small">{counts.mastered} maîtrisés · {counts.learning} en cours · {counts.weak} à retravailler · {counts.new} jamais vus</div>

        {tab === 'maths' && (
          <>
            <div className="grid-head" style={{ gridTemplateColumns: '34px repeat(10, minmax(0, 1fr))' }}>
              <span />
              {MULTIPLIERS.map((m) => <span key={m}>{m}</span>)}
            </div>
            {tables.map((t) => (
              <div key={t} className="grid-row" style={{ gridTemplateColumns: '34px repeat(10, minmax(0, 1fr))' }}>
                <span className="grid-row__label">×{t}</span>
                {MULTIPLIERS.map((m) => {
                  const level = state.mastery[multiplicationId(t, m)]?.level ?? 'new';
                  return <span key={m} className="cell" style={{ background: LEVEL_COLORS[level] }} title={`${t} × ${m} : ${LEVEL_LABELS[level]}`} />;
                })}
              </div>
            ))}
          </>
        )}

        {tab === 'francais' && (
          <>
            {f.conjugation.on && f.conjugation.verbs.length > 0 && (
              <>
                {f.conjugation.tenses.length > 1 && (
                  <div className="chips">
                    {f.conjugation.tenses.map((t) => (
                      <button key={t} type="button" className={t === activeTense ? 'chip chip--on chip--sm' : 'chip chip--sm'} onClick={() => setTense(t)}>{TENSE_LABELS[t]}</button>
                    ))}
                  </div>
                )}
                <div className="grid-head" style={{ gridTemplateColumns: '74px repeat(6, minmax(0, 1fr))' }}>
                  <span />
                  {PRONOUN_VARIANTS.map((v) => <span key={v[0]}>{v[0] === 'il' ? 'il' : v[0] === 'ils' ? 'ils' : v[0]}</span>)}
                </div>
                {f.conjugation.verbs.map((verb) => (
                  <div key={verb} className="grid-row" style={{ gridTemplateColumns: '74px repeat(6, minmax(0, 1fr))' }}>
                    <span className="grid-row__label grid-row__label--word">{verb}</span>
                    {[0, 1, 2, 3, 4, 5].map((p) => {
                      const level = state.mastery[`conj:${activeTense}:${verb}:${p}`]?.level ?? 'new';
                      return <span key={p} className="cell" style={{ background: LEVEL_COLORS[level] }} title={`${PRONOUN_VARIANTS[p].join('/')} · ${verb} : ${LEVEL_LABELS[level]}`} />;
                    })}
                  </div>
                ))}
              </>
            )}
            {f.invariables.on && (
              <div className="stack-xs"><span className="small"><strong>Mots invariables</strong></span><Cells ids={ids.filter((i) => i.startsWith('inv:'))} mastery={state.mastery} /></div>
            )}
            {f.accords.on && (
              <div className="stack-xs"><span className="small"><strong>Accords</strong></span><Cells ids={ids.filter((i) => i.startsWith('pl:') || i.startsWith('fem:'))} mastery={state.mastery} /></div>
            )}
          </>
        )}

        {tab === 'anglais' && state.settings.anglais.themes.map((theme) => (
          <div key={theme} className="stack-xs">
            <span className="small"><strong>{THEME_LABELS[theme as Theme] ?? theme}</strong></span>
            <Cells ids={englishWords({ ...state.settings, anglais: { ...state.settings.anglais, themes: [theme] } }).map((w) => `en:${w.theme}:${w.fr}`)} mastery={state.mastery} />
          </div>
        ))}

        <div className="legend">
          {(Object.keys(LEVEL_COLORS) as Level[]).map((l) => (
            <span key={l}><i style={{ background: LEVEL_COLORS[l] }} />{LEVEL_LABELS[l]}</span>
          ))}
        </div>
      </section>

      <section className="card stack-xs">
        <h2 className="label">Les plus ratés</h2>
        <div className="muted">{worst.length ? worst.join(' · ') : 'Aucune erreur pour l’instant.'}</div>
      </section>
    </>
  );
}

function History({ state }: { state: AppState }) {
  const last = [...state.ledger].reverse().slice(0, 6);
  if (last.length === 0) return null;
  return (
    <section className="card stack-xs">
      <h2 className="label">Historique de la tirelire</h2>
      {last.map((e) => (
        <div key={e.id} className="row small">
          <span className="muted">{new Date(e.at).toLocaleString('fr-FR', { weekday: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</span>
          <span>{e.type === 'earn' ? 'Série gagnée' : e.type === 'spend' ? 'Temps utilisé' : 'Ajustement'}</span>
          <strong className={e.minutes >= 0 ? 'good' : ''}>{e.minutes >= 0 ? '+' : ''}{e.minutes} min</strong>
        </div>
      ))}
    </section>
  );
}

export function SettingsHome({ onBack, onMaths, onFrancais, onAnglais }: { onBack: () => void; onMaths: () => void; onFrancais: () => void; onAnglais: () => void }) {
  const { state, update } = useApp();
  const g = state.settings.general;
  const m = state.settings.maths;
  const fr = state.settings.francais;
  const en = state.settings.anglais;
  const [newCode, setNewCode] = useState('');
  const [codeSaved, setCodeSaved] = useState(false);
  const setGeneral = (patch: Partial<typeof g>) =>
    update((s) => ({ ...s, settings: { ...s.settings, general: { ...s.settings.general, ...patch } } }));

  return (
    <Screen>
      <div className="row row--start">
        <IconButton label="Retour" onClick={onBack}>{Icons.back}</IconButton>
        <h1 className="title">Réglages</h1>
      </div>

      <section className="card stack-xs">
        <h2 className="label">Par matière</h2>
        <button type="button" className="list-row" onClick={onMaths}>
          <i className="dot" style={{ background: '#2F5BEA' }} />
          <span className="list-row__text"><strong>Maths</strong><span className="muted small">{m.chronoOn ? `Chrono ${m.chronoSeconds} s` : 'Sans chrono'} · {m.tables.length} tables</span></span>
          {Icons.chevron}
        </button>
        <button type="button" className="list-row" onClick={onFrancais}>
          <i className="dot" style={{ background: '#B83232' }} />
          <span className="list-row__text"><strong>Français</strong><span className="muted small">{fr.chronoOn ? `Chrono ${fr.chronoSeconds} s` : 'Sans chrono'} · {[fr.conjugation.on, fr.invariables.on, fr.accords.on].filter(Boolean).length} exercices actifs</span></span>
          {Icons.chevron}
        </button>
        <button type="button" className="list-row" onClick={onAnglais}>
          <i className="dot" style={{ background: '#1E7A55' }} />
          <span className="list-row__text"><strong>Anglais</strong><span className="muted small">{en.chronoOn ? `Chrono ${en.chronoSeconds} s` : 'Sans chrono'} · {en.themes.length} thèmes actifs</span></span>
          {Icons.chevron}
        </button>
      </section>

      <section className="card stack-xs">
        <h2 className="label">Général</h2>
        <div className="list-row">
          <span className="list-row__text"><strong>Minutes par série gagnée</strong></span>
          <Stepper value={`${g.minutesPerSeries} min`} label="de minutes par série"
            onMinus={() => setGeneral({ minutesPerSeries: Math.max(1, g.minutesPerSeries - 1) })}
            onPlus={() => setGeneral({ minutesPerSeries: Math.min(30, g.minutesPerSeries + 1) })} />
        </div>
        <div className="list-row">
          <span className="list-row__text"><strong>Plafond par semaine</strong></span>
          <Stepper value={formatMinutes(g.weeklyCapMinutes)} label="de plafond"
            onMinus={() => setGeneral({ weeklyCapMinutes: Math.max(15, g.weeklyCapMinutes - 15) })}
            onPlus={() => setGeneral({ weeklyCapMinutes: Math.min(600, g.weeklyCapMinutes + 15) })} />
        </div>
        <div className="list-row">
          <span className="list-row__text"><strong>Bonnes réponses d’affilée</strong></span>
          <strong>{g.streakTarget}</strong>
        </div>
        <form className="list-row" onSubmit={(e) => {
          e.preventDefault();
          if (!/^\d{4}$/.test(newCode)) return;
          update((s) => ({ ...s, settings: { ...s.settings, parentCode: newCode } }));
          setNewCode('');
          setCodeSaved(true);
        }}>
          <label className="list-row__text"><strong>Nouveau code parent</strong>
            <input className="code-input" value={newCode} inputMode="numeric" type="password" autoComplete="new-password"
              onChange={(e) => { setCodeSaved(false); setNewCode(e.target.value.replace(/\D/g, '').slice(0, 4)); }} />
          </label>
          <button type="submit" className="btn btn--small" disabled={newCode.length !== 4}>{codeSaved ? 'Enregistré' : 'Changer'}</button>
        </form>
        <div className="list-row">
          <span className="list-row__text"><strong>Ajuster la tirelire</strong><span className="muted small">Cadeau ou retrait exceptionnel</span></span>
          <div className="row row--gap">
            <button type="button" className="btn btn--small" onClick={() => update((s) => ({ ...s, ledger: [...s.ledger, adjustEntry(-5, new Date())] }))}>−5</button>
            <button type="button" className="btn btn--small" onClick={() => update((s) => ({ ...s, ledger: [...s.ledger, adjustEntry(5, new Date())] }))}>+5</button>
          </div>
        </div>
      </section>
      <AccountSection />
      <ResetSection />
      <p className="muted small">Les changements s’appliquent dès la prochaine partie, sur tous les appareils connectés au compte. Une table désactivée garde sa progression.</p>
    </Screen>
  );
}

export function SettingsMaths({ onBack }: { onBack: () => void }) {
  const { state, update } = useApp();
  const m = state.settings.maths;
  const setMaths = (patch: Partial<typeof m>) =>
    update((s) => ({ ...s, settings: { ...s.settings, maths: { ...s.settings.maths, ...patch } } }));
  const toggleTable = (t: number) => {
    const on = m.tables.includes(t);
    if (on && m.tables.length === 1) return; // au moins une table active
    setMaths({ tables: on ? m.tables.filter((x) => x !== t) : [...m.tables, t].sort((a, b) => a - b) });
  };

  return (
    <Screen>
      <div className="row row--start">
        <IconButton label="Retour" onClick={onBack}>{Icons.back}</IconButton>
        <i className="dot dot--lg" style={{ background: '#2F5BEA' }} />
        <h1 className="title">Réglages Maths</h1>
      </div>

      <section className="card stack-sm">
        <div className="row">
          <span className="list-row__text"><strong>Chrono</strong><span className="muted small">Temps par question</span></span>
          <Switch on={m.chronoOn} label="Chrono en maths" onChange={(v) => setMaths({ chronoOn: v })} />
        </div>
        {m.chronoOn && (
          <div className="row">
            <span className="muted">Durée</span>
            <Stepper value={`${m.chronoSeconds} s`} label="de temps en maths"
              onMinus={() => setMaths({ chronoSeconds: Math.max(2, m.chronoSeconds - 1) })}
              onPlus={() => setMaths({ chronoSeconds: Math.min(60, m.chronoSeconds + 1) })} />
          </div>
        )}
        {!m.chronoOn && <p className="muted small">Sans chrono, les séries rapportent toujours des minutes.</p>}
      </section>

      <section className="card stack-sm">
        <span className="list-row__text"><strong>Tables de multiplication</strong><span className="muted small">{m.tables.length} tables · {m.tables.length * 10} calculs</span></span>
        <div className="chips chips--tables">
          {ALL_TABLES.map((t) => (
            <button type="button" key={t} className={m.tables.includes(t) ? 'chip chip--on' : 'chip'} aria-pressed={m.tables.includes(t)} onClick={() => toggleTable(t)}>{t}</button>
          ))}
        </div>
      </section>
      <p className="muted small">Calcul mental, conversions et lecture de l’heure arrivent à l’étape 3.</p>
    </Screen>
  );
}
