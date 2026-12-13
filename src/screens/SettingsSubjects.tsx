// Réglages par matière : Français et Anglais (le chrono, les exercices et leur contenu).

import { useState } from 'react';
import type { ReactNode } from 'react';
import { useApp } from '../state/AppContext';
import { PERSON_LABELS, TENSES, TENSE_LABELS, conjugate } from '../domain/conjugation';
import type { Tense } from '../domain/conjugation';
import { THEMES, THEME_LABELS, VOCABULARY } from '../domain/content';
import type { Theme } from '../domain/content';
import { englishWords, verbForms } from '../domain/questions';
import type { AnglaisSettings, ChronoSettings, FrancaisSettings, MathsSettings, WordPair } from '../domain/types';
import { ALL_TABLES } from '../domain/maths';
import { MENTAL_LABELS, MENTAL_TYPES, PRECISIONS, PRECISION_LABELS, UNITS, UNIT_LABELS, clockIds, conversionIds, mentalIds } from '../domain/mathsExtra';
import { Icons, IconButton, Screen, Stepper, Switch } from '../components/ui';

const BLUE = '#2F5BEA';
const RED = '#B83232';
const GREEN = '#1E7A55';

export function SubjectHeader({ title, color, onBack }: { title: string; color: string; onBack: () => void }) {
  return (
    <div className="row row--start">
      <IconButton label="Retour" onClick={onBack}>{Icons.back}</IconButton>
      <i className="dot dot--lg" style={{ background: color }} />
      <h1 className="title">{title}</h1>
    </div>
  );
}

export function ChronoCard({ value, label, onChange }: { value: ChronoSettings; label: string; onChange: (v: ChronoSettings) => void }) {
  return (
    <section className="card stack-sm">
      <div className="row">
        <span className="list-row__text"><strong>Chrono</strong><span className="muted small">Temps par question</span></span>
        <Switch on={value.chronoOn} label={`Chrono ${label}`} onChange={(v) => onChange({ ...value, chronoOn: v })} />
      </div>
      {value.chronoOn ? (
        <div className="row">
          <span className="muted">Durée</span>
          <Stepper value={`${value.chronoSeconds} s`} label={`de temps ${label}`}
            onMinus={() => onChange({ ...value, chronoSeconds: Math.max(2, value.chronoSeconds - 1) })}
            onPlus={() => onChange({ ...value, chronoSeconds: Math.min(120, value.chronoSeconds + 1) })} />
        </div>
      ) : (
        <p className="muted small">Sans chrono, les séries rapportent toujours des minutes.</p>
      )}
    </section>
  );
}

function Exercise({ title, detail, on, onToggle, children }: { title: string; detail: string; on: boolean; onToggle: (v: boolean) => void; children?: ReactNode }) {
  return (
    <section className="card stack-sm">
      <div className="row">
        <span className="list-row__text"><strong>{title}</strong><span className="muted small">{detail}</span></span>
        <Switch on={on} label={title} onChange={onToggle} />
      </div>
      {on && children}
    </section>
  );
}

function Chip({ on, children, onClick, color }: { on: boolean; children: ReactNode; onClick: () => void; color?: string }) {
  return (
    <button type="button" className={on ? 'chip chip--on' : 'chip'} aria-pressed={on} onClick={onClick} style={on && color ? { background: color, borderColor: color } : undefined}>
      {children}
    </button>
  );
}

function Removable({ label, onRemove }: { label: string; onRemove: () => void }) {
  return (
    <span className="pill">
      {label}
      <button type="button" aria-label={`Retirer ${label}`} onClick={onRemove}>×</button>
    </span>
  );
}

function AddLine({ placeholder, button, onAdd, color }: { placeholder: string; button: string; onAdd: (v: string) => string | null; color: string }) {
  const [v, setV] = useState('');
  const [msg, setMsg] = useState<string | null>(null);
  return (
    <form className="add-line" onSubmit={(e) => { e.preventDefault(); if (!v.trim()) return; const m = onAdd(v.trim()); setMsg(m); if (!m) setV(''); }}>
      <input value={v} onChange={(e) => { setV(e.target.value); setMsg(null); }} placeholder={placeholder} aria-label={placeholder} autoCapitalize="none" autoCorrect="off" spellCheck={false} />
      <button type="submit" className="btn btn--small" style={{ color, borderColor: color }} disabled={!v.trim()}>{button}</button>
      {msg && <p className="muted small add-line__msg">{msg}</p>}
    </form>
  );
}

function PairList({ pairs, color, onChange, fromLabel, toLabel }: { pairs: WordPair[]; color: string; onChange: (p: WordPair[]) => void; fromLabel: string; toLabel: string }) {
  const [open, setOpen] = useState(false);
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  return (
    <div className="stack-xs">
      <button type="button" className="link-btn link-btn--left" onClick={() => setOpen(!open)}>{open ? 'Masquer la liste' : `Voir la liste (${pairs.length})`}</button>
      {open && (
        <>
          {pairs.map((p) => (
            <div key={p.from} className="pair-row">
              <span>{p.from}</span><span className="muted">→</span><strong>{p.to}</strong>
              <button type="button" aria-label={`Retirer ${p.from}`} onClick={() => onChange(pairs.filter((x) => x.from !== p.from))}>×</button>
            </div>
          ))}
          <form className="pair-add" onSubmit={(e) => {
            e.preventDefault();
            if (!from.trim() || !to.trim()) return;
            onChange([...pairs.filter((x) => x.from !== from.trim()), { from: from.trim(), to: to.trim() }]);
            setFrom(''); setTo('');
          }}>
            <input value={from} onChange={(e) => setFrom(e.target.value)} placeholder={fromLabel} aria-label={fromLabel} autoCorrect="off" spellCheck={false} />
            <input value={to} onChange={(e) => setTo(e.target.value)} placeholder={toLabel} aria-label={toLabel} autoCorrect="off" spellCheck={false} />
            <button type="submit" className="btn btn--small" style={{ color, borderColor: color }} disabled={!from.trim() || !to.trim()}>Ajouter</button>
          </form>
        </>
      )}
    </div>
  );
}

/** Édition des formes d'un verbe (correction, ou saisie d'un verbe absent de la base). */
function VerbEditor({ verb, tenses, onClose }: { verb: string; tenses: Tense[]; onClose: () => void }) {
  const { state, update } = useApp();
  const initial = (t: Tense) => {
    const custom = state.settings.francais.conjugation.custom[verb]?.[t];
    if (custom) return [...custom];
    const base = verbForms(state.settings, verb, t);
    return base ? base.map((f) => f.join(' / ')) : ['', '', '', '', '', ''];
  };
  const [forms, setForms] = useState<Record<string, string[]>>(() => Object.fromEntries(tenses.map((t) => [t, initial(t)])));
  const known = conjugate(verb) !== null;
  const complete = tenses.every((t) => forms[t].every((f) => f.trim() !== ''));

  return (
    <div className="verb-editor">
      <div className="row"><strong>Formes de « {verb} »</strong><button type="button" className="link-btn" onClick={onClose}>Fermer</button></div>
      {!known && <p className="muted small">Ce verbe n’est pas dans la base : saisissez ses formes. Plusieurs réponses possibles : séparez-les par « / ».</p>}
      {tenses.map((t) => (
        <div key={t} className="stack-xs">
          <span className="muted small"><strong>{TENSE_LABELS[t]}</strong></span>
          {PERSON_LABELS.map((p, i) => (
            <label key={p} className="form-line">
              <span>{p}</span>
              <input value={forms[t][i]} autoCapitalize="none" autoCorrect="off" spellCheck={false}
                onChange={(e) => setForms({ ...forms, [t]: forms[t].map((x, j) => (j === i ? e.target.value : x)) })} />
            </label>
          ))}
        </div>
      ))}
      <button type="button" className="btn btn--small" disabled={!complete} onClick={() => {
        update((s) => {
          const c = s.settings.francais.conjugation;
          const custom = { ...c.custom, [verb]: { ...c.custom[verb], ...Object.fromEntries(tenses.map((t) => [t, forms[t].map((f) => f.trim())])) } };
          return { ...s, settings: { ...s.settings, francais: { ...s.settings.francais, conjugation: { ...c, custom } } } };
        });
        onClose();
      }}>Enregistrer ces formes</button>
    </div>
  );
}

export function SettingsFrancais({ onBack }: { onBack: () => void }) {
  const { state, update } = useApp();
  const f = state.settings.francais;
  const [editing, setEditing] = useState<string | null>(null);
  const set = (patch: Partial<FrancaisSettings>) => update((s) => ({ ...s, settings: { ...s.settings, francais: { ...s.settings.francais, ...patch } } }));
  const c = f.conjugation;
  const setConj = (patch: Partial<FrancaisSettings['conjugation']>) => set({ conjugation: { ...c, ...patch } });
  const missing = c.verbs.filter((v) => c.tenses.some((t) => !verbForms(state.settings, v, t)));

  return (
    <Screen>
      <SubjectHeader title="Réglages Français" color={RED} onBack={onBack} />
      <ChronoCard value={f} label="en français" onChange={(v) => set({ chronoOn: v.chronoOn, chronoSeconds: v.chronoSeconds })} />

      <Exercise title="Conjugaison" detail={`${c.tenses.length} temps · ${c.verbs.length} verbes`} on={c.on} onToggle={(on) => setConj({ on })}>
        <span className="muted small"><strong>Temps</strong></span>
        <div className="chips">
          {TENSES.map((t) => (
            <Chip key={t} color={RED} on={c.tenses.includes(t)} onClick={() => {
              const on = c.tenses.includes(t);
              if (on && c.tenses.length === 1) return;
              setConj({ tenses: on ? c.tenses.filter((x) => x !== t) : TENSES.filter((x) => x === t || c.tenses.includes(x)) });
            }}>{TENSE_LABELS[t]}</Chip>
          ))}
        </div>
        <span className="muted small"><strong>Verbes</strong> · touchez un verbe pour voir ou corriger ses formes</span>
        <div className="chips">
          {c.verbs.map((v) => (
            <span key={v} className={missing.includes(v) ? 'pill pill--warn' : 'pill'}>
              <button type="button" className="pill__label" onClick={() => setEditing(editing === v ? null : v)}>{v}</button>
              <button type="button" aria-label={`Retirer ${v}`} onClick={() => setConj({ verbs: c.verbs.filter((x) => x !== v) })}>×</button>
            </span>
          ))}
        </div>
        {missing.length > 0 && <p className="error-text">Formes à saisir pour : {missing.join(', ')} (ces verbes ne sont pas encore posés).</p>}
        {editing && <VerbEditor key={editing + c.tenses.join()} verb={editing} tenses={c.tenses} onClose={() => setEditing(null)} />}
        <AddLine placeholder="Ajouter un verbe (ex. venir)" button="Ajouter" color={RED} onAdd={(raw) => {
          const v = raw.toLowerCase();
          if (c.verbs.includes(v)) return 'Ce verbe est déjà dans la liste.';
          setConj({ verbs: [...c.verbs, v] });
          if (!conjugate(v)) { setEditing(v); return null; }
          return null;
        }} />
      </Exercise>

      <Exercise title="Mots invariables" detail={`${f.invariables.words.length} mots · lus à voix haute`} on={f.invariables.on} onToggle={(on) => set({ invariables: { ...f.invariables, on } })}>
        <div className="chips">
          {f.invariables.words.map((w) => (
            <Removable key={w} label={w} onRemove={() => set({ invariables: { ...f.invariables, words: f.invariables.words.filter((x) => x !== w) } })} />
          ))}
        </div>
        <AddLine placeholder="Ajouter un mot (ex. quelquefois)" button="Ajouter" color={RED} onAdd={(raw) => {
          const w = raw.toLowerCase();
          if (f.invariables.words.includes(w)) return 'Ce mot est déjà dans la liste.';
          set({ invariables: { ...f.invariables, words: [...f.invariables.words, w] } });
          return null;
        }} />
      </Exercise>

      <Exercise title="Accords" detail="Pluriel des noms, féminin" on={f.accords.on} onToggle={(on) => set({ accords: { ...f.accords, on } })}>
        <div className="chips">
          {/* Au moins une des deux catégories reste cochée. */}
          <Chip color={RED} on={f.accords.plural} onClick={() => f.accords.feminine && set({ accords: { ...f.accords, plural: !f.accords.plural } })}>Pluriel</Chip>
          <Chip color={RED} on={f.accords.feminine} onClick={() => f.accords.plural && set({ accords: { ...f.accords, feminine: !f.accords.feminine } })}>Féminin</Chip>
        </div>
        {f.accords.plural && (
          <>
            <span className="muted small"><strong>Pluriel</strong> · « un cheval » → « des chevaux »</span>
            <PairList pairs={f.accords.plurals} color={RED} fromLabel="un cheval" toLabel="chevaux" onChange={(plurals) => set({ accords: { ...f.accords, plurals } })} />
          </>
        )}
        {f.accords.feminine && (
          <>
            <span className="muted small"><strong>Féminin</strong> · « il est petit » → « elle est petite », « un lion » → « une lionne »</span>
            <PairList pairs={f.accords.feminines} color={RED} fromLabel="il est petit" toLabel="petite" onChange={(feminines) => set({ accords: { ...f.accords, feminines } })} />
          </>
        )}
      </Exercise>
      <p className="muted small">Les changements s’appliquent dès la prochaine partie, sur tous les appareils.</p>
    </Screen>
  );
}

export function SettingsAnglais({ onBack }: { onBack: () => void }) {
  const { state, update } = useApp();
  const a = state.settings.anglais;
  const set = (patch: Partial<AnglaisSettings>) => update((s) => ({ ...s, settings: { ...s.settings, anglais: { ...s.settings.anglais, ...patch } } }));
  const [theme, setTheme] = useState<string>(a.themes[0] ?? 'animaux');
  const [fr, setFr] = useState('');
  const [en, setEn] = useState('');
  const words = englishWords({ ...state.settings, anglais: { ...a, themes: [theme] } });
  const total = englishWords(state.settings).length;

  return (
    <Screen>
      <SubjectHeader title="Réglages Anglais" color={GREEN} onBack={onBack} />
      <ChronoCard value={a} label="en anglais" onChange={(v) => set({ chronoOn: v.chronoOn, chronoSeconds: v.chronoSeconds })} />

      <section className="card stack-sm">
        <span className="list-row__text"><strong>Thèmes</strong><span className="muted small">{a.themes.length} thèmes · {total} mots</span></span>
        <div className="chips">
          {THEMES.map((t) => (
            <Chip key={t} color={GREEN} on={a.themes.includes(t)} onClick={() => {
              const on = a.themes.includes(t);
              set({ themes: on ? a.themes.filter((x) => x !== t) : THEMES.filter((x) => x === t || a.themes.includes(x)) });
            }}>{THEME_LABELS[t]}</Chip>
          ))}
        </div>
      </section>

      <section className="card stack-sm">
        <strong>Mots du thème</strong>
        <select className="select" value={theme} onChange={(e) => setTheme(e.target.value)} aria-label="Thème">
          {THEMES.map((t) => <option key={t} value={t}>{THEME_LABELS[t]}{a.themes.includes(t) ? '' : ' (inactif)'}</option>)}
        </select>
        <div className="stack-xs">
          {words.map((w) => {
            const id = `en:${w.theme}:${w.fr}`;
            const isExtra = !VOCABULARY[w.theme as Theme]?.some((x) => x.fr === w.fr);
            return (
              <div key={id} className="pair-row">
                <span>{w.fr}</span><span className="muted">→</span><strong>{w.en.join(' / ')}</strong>
                <button type="button" aria-label={`Retirer ${w.fr}`} onClick={() => isExtra
                  ? set({ extraWords: a.extraWords.filter((x) => !(x.theme === w.theme && x.fr === w.fr)) })
                  : set({ removed: [...a.removed, id] })}>×</button>
              </div>
            );
          })}
          {a.removed.some((id) => id.startsWith(`en:${theme}:`)) && (
            <button type="button" className="link-btn link-btn--left" onClick={() => set({ removed: a.removed.filter((id) => !id.startsWith(`en:${theme}:`)) })}>Remettre les mots retirés de ce thème</button>
          )}
        </div>
        <form className="pair-add" onSubmit={(e) => {
          e.preventDefault();
          const answers = en.split('/').map((x) => x.trim()).filter(Boolean);
          if (!fr.trim() || answers.length === 0) return;
          set({ extraWords: [...a.extraWords.filter((x) => !(x.theme === theme && x.fr === fr.trim())), { theme, fr: fr.trim(), en: answers }] });
          setFr(''); setEn('');
        }}>
          <input value={fr} onChange={(e) => setFr(e.target.value)} placeholder="français (la baleine)" aria-label="Mot en français" autoCorrect="off" spellCheck={false} />
          <input value={en} onChange={(e) => setEn(e.target.value)} placeholder="anglais (whale)" aria-label="Mot en anglais" autoCapitalize="none" autoCorrect="off" spellCheck={false} lang="en" />
          <button type="submit" className="btn btn--small" style={{ color: GREEN, borderColor: GREEN }} disabled={!fr.trim() || !en.trim()}>Ajouter</button>
        </form>
        <p className="muted small">Plusieurs réponses possibles : séparez-les par « / » (ex. mum / mother).</p>
      </section>

      <section className="card">
        <div className="row">
          <span className="list-row__text"><strong>Majuscules tolérées</strong><span className="muted small">« monday » accepté pour « Monday »</span></span>
          <Switch on={a.caseTolerant} label="Majuscules tolérées" onChange={(v) => set({ caseTolerant: v })} />
        </div>
      </section>
      <p className="muted small">« a cat » et « the cat » sont acceptés pour « cat ».</p>
    </Screen>
  );
}

function Segmented<T extends string | number>({ options, value, onChange, label }: { options: [T, string][]; value: T; onChange: (v: T) => void; label: string }) {
  return (
    <div className="segmented segmented--auto" role="radiogroup" aria-label={label} style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}>
      {options.map(([v, text]) => (
        <button key={String(v)} type="button" role="radio" aria-checked={v === value} className={v === value ? 'on' : ''} onClick={() => onChange(v)}>{text}</button>
      ))}
    </div>
  );
}

export function SettingsMathsFull({ onBack }: { onBack: () => void }) {
  const { state, update } = useApp();
  const m = state.settings.maths;
  const set = (patch: Partial<MathsSettings>) => update((s) => ({ ...s, settings: { ...s.settings, maths: { ...s.settings.maths, ...patch } } }));
  const toggleIn = <T,>(list: T[], v: T) => (list.includes(v) ? (list.length > 1 ? list.filter((x) => x !== v) : list) : [...list, v]);

  return (
    <Screen>
      <SubjectHeader title="Réglages Maths" color={BLUE} onBack={onBack} />
      <ChronoCard value={m} label="en maths" onChange={(v) => set({ chronoOn: v.chronoOn, chronoSeconds: v.chronoSeconds })} />

      <Exercise title="Tables de multiplication" detail={`${m.tables.length} tables · ${m.tables.length * 10} calculs`} on={m.tablesOn} onToggle={(tablesOn) => set({ tablesOn })}>
        <div className="chips chips--tables">
          {ALL_TABLES.map((t) => (
            <Chip key={t} on={m.tables.includes(t)} onClick={() => set({ tables: toggleIn(m.tables, t).sort((a, b) => a - b) })}>{t}</Chip>
          ))}
        </div>
      </Exercise>

      <Exercise title="Calcul mental" detail={`${m.mental.types.length} types · ${mentalIds({ ...m, mental: { ...m.mental, on: true } }).length} calculs`} on={m.mental.on} onToggle={(on) => set({ mental: { ...m.mental, on } })}>
        <span className="muted small"><strong>Types</strong></span>
        <div className="chips">
          {MENTAL_TYPES.map((t) => (
            <Chip key={t} on={m.mental.types.includes(t)} onClick={() => set({ mental: { ...m.mental, types: MENTAL_TYPES.filter((x) => (x === t ? !m.mental.types.includes(t) || m.mental.types.length === 1 : m.mental.types.includes(x))) } })}>{MENTAL_LABELS[t]}</Chip>
          ))}
        </div>
        <span className="muted small"><strong>Nombres jusqu’à</strong></span>
        <Segmented label="Nombres jusqu’à" value={m.mental.max} options={[[20, '20'], [100, '100'], [1000, '1 000']]} onChange={(max) => set({ mental: { ...m.mental, max } })} />
      </Exercise>

      <Exercise title="Conversions" detail={`${m.conversions.units.length} unités · ${conversionIds({ ...m, conversions: { ...m.conversions, on: true } }).length} calculs`} on={m.conversions.on} onToggle={(on) => set({ conversions: { ...m.conversions, on } })}>
        <div className="chips">
          {UNITS.map((u) => (
            <Chip key={u} on={m.conversions.units.includes(u)} onClick={() => set({ conversions: { ...m.conversions, units: UNITS.filter((x) => (x === u ? !m.conversions.units.includes(u) || m.conversions.units.length === 1 : m.conversions.units.includes(x))) } })}>{UNIT_LABELS[u]}</Chip>
          ))}
        </div>
      </Exercise>

      <Exercise title="Lire l’heure" detail={`Horloge à aiguilles · ${clockIds({ ...m, clock: { ...m.clock, on: true } }).length} heures`} on={m.clock.on} onToggle={(on) => set({ clock: { ...m.clock, on } })}>
        <span className="muted small"><strong>Précision</strong></span>
        <Segmented label="Précision" value={m.clock.precision} options={PRECISIONS.map((p) => [p, PRECISION_LABELS[p]] as [typeof p, string])} onChange={(precision) => set({ clock: { ...m.clock, precision } })} />
        <div className="row">
          <span className="muted">Chrono pour l’heure</span>
          <Stepper value={`${m.clock.seconds} s`} label="de temps pour l’heure"
            onMinus={() => set({ clock: { ...m.clock, seconds: Math.max(3, m.clock.seconds - 1) } })}
            onPlus={() => set({ clock: { ...m.clock, seconds: Math.min(120, m.clock.seconds + 1) } })} />
        </div>
      </Exercise>
      <p className="muted small">Dans une partie de maths, les exercices actifs sont mélangés. Une table ou un exercice désactivé garde sa progression.</p>
    </Screen>
  );
}
