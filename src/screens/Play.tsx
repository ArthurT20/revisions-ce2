// Une partie dans une matière : questions en continu, compteur de 10 d'affilée,
// écran d'erreur, écran de victoire (+5 min) et écran de plafond atteint.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useApp } from '../state/AppContext';
import { dayKey, formatMinutes } from '../domain/dates';
import { FAST_SECONDS } from '../domain/defaults';
import { pickNext, updateMastery } from '../domain/mastery';
import { isCorrectNumber } from '../domain/maths';
import { buildQuestion, isCorrectText, questionIds } from '../domain/questions';
import { isCorrectClock } from '../domain/mathsExtra';
import { ClockFace } from '../components/ClockFace';
import type { Question } from '../domain/questions';
import { applyAnswer } from '../domain/streak';
import type { StreakState } from '../domain/streak';
import type { AppState, Subject } from '../domain/types';
import { balance, earnEntry, earnedThisWeek, minutesToGrant } from '../domain/wallet';
import { Icons, IconButton, Keypad, Screen, Star, Stars, TimerRing } from '../components/ui';
import { canSpeak, hasFrenchVoice, isAppleTouch, speak } from '../components/speech';

type Phase =
  | { kind: 'question' }
  | { kind: 'error'; given: string; timeout: boolean }
  | { kind: 'won'; granted: number; balanceAfter: number; weekAfter: number }
  | { kind: 'capped'; balanceAfter: number };

const ERROR_DELAY_MS = 2500;
const MAX_DIGITS = 4;

const SUBJECT_TAG: Record<Subject, string> = { maths: 'tag--maths', francais: 'tag--fr', anglais: 'tag--en' };

function nextQuestion(ids: string[], state: AppState, previousId: string | null): Question | null {
  let pool = ids;
  for (let tries = 0; tries < 20 && pool.length > 0; tries++) {
    const id = pickNext(pool, state.mastery, previousId);
    const q = buildQuestion(id, state);
    if (q) return q;
    pool = pool.filter((x) => x !== id);
  }
  return null;
}

export function Play({ subject, onExit }: { subject: Subject; onExit: () => void }) {
  const { state, update } = useApp();
  const { general } = state.settings;
  const chrono = state.settings[subject];
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const ids = useMemo(() => questionIds(state, subject), [state.settings, subject]);

  const stateRef = useRef(state);
  stateRef.current = state;

  const [question, setQuestion] = useState<Question | null>(() => nextQuestion(ids, state, null));
  const [input, setInput] = useState('');
  // Lecture de l'heure : deux cases (heures, minutes) et la case active.
  const [hours, setHours] = useState('');
  const [minutes, setMinutes] = useState('');
  const [clockField, setClockField] = useState<'h' | 'm'>('h');
  const [phase, setPhase] = useState<Phase>({ kind: 'question' });
  const [streak, setStreak] = useState<StreakState>({ count: 0, best: state.records[subject] });
  const [now, setNow] = useState(() => Date.now());
  const startedAt = useRef(Date.now());
  const answered = useRef(false);
  const textRef = useRef<HTMLInputElement>(null);

  const limitMs = (question?.timeLimitSeconds ?? chrono.chronoSeconds) * 1000;
  const remainingMs = Math.max(0, limitMs - (now - startedAt.current));

  // Dernière question lue à voix haute (pour ne pas relire, ni annuler une lecture lancée par un appui).
  const spokenFor = useRef<string | null>(null);
  const questionRef = useRef(question);
  questionRef.current = question;

  /** Question suivante. fromTap : appelé pendant un appui, la dictée peut alors être lue tout de suite (iPhone). */
  const goNext = useCallback((fromTap = false) => {
    const q = nextQuestion(ids, stateRef.current, questionRef.current?.id ?? null);
    setQuestion(q);
    spokenFor.current = null;
    if (fromTap && q?.speak) {
      speak(q.speak, { fromTap: true });
      spokenFor.current = q.id + ':' + Date.now();
    }
    setInput('');
    setHours('');
    setMinutes('');
    setClockField('h');
    setPhase({ kind: 'question' });
    startedAt.current = Date.now();
    setNow(Date.now());
    answered.current = false;
  }, [ids]);

  const submit = useCallback(
    (given: string, timeout: boolean) => {
      if (answered.current || !question) return;
      answered.current = true;
      const at = new Date();
      const ms = Date.now() - startedAt.current;
      let correct = false;
      if (!timeout) {
        if (question.kind === 'number') correct = isCorrectNumber(given, question.answers[0]);
        else if (question.kind === 'clock' && question.clock) {
          const [hh, mm] = given.split(':');
          correct = isCorrectClock(hh ?? '', mm ?? '', question.clock.h, question.clock.m);
        } else correct = isCorrectText(given, question);
      }
      const inTime = !chrono.chronoOn || ms <= limitMs;
      const ok = correct && inTime;
      const fast = ok && ms < FAST_SECONDS[subject] * 1000;
      const outcome = applyAnswer(streak, ok, general.streakTarget);
      setStreak(outcome.state);

      const s = stateRef.current;
      const mastery = { ...s.mastery, [question.id]: updateMastery(s.mastery[question.id], { correct, inTime, fast, day: dayKey(at), at: at.toISOString() }) };
      const records = { ...s.records, [subject]: Math.max(s.records[subject], outcome.state.best) };
      let ledger = s.ledger;
      let next: Phase = { kind: 'error', given, timeout: timeout || !inTime };
      if (outcome.kind === 'continue') next = { kind: 'question' };
      if (outcome.kind === 'won') {
        const week = earnedThisWeek(s.ledger, at);
        const granted = minutesToGrant(week, s.settings.general.minutesPerSeries, s.settings.general.weeklyCapMinutes);
        if (granted > 0) ledger = [...s.ledger, earnEntry(granted, subject, at)];
        const balanceAfter = balance(ledger);
        next = granted > 0 ? { kind: 'won', granted, balanceAfter, weekAfter: week + granted } : { kind: 'capped', balanceAfter };
      }
      const nextState = { ...s, mastery, records, ledger };
      stateRef.current = nextState;
      update(() => nextState);

      if (next.kind === 'question') goNext(true);
      else setPhase(next);
    },
    [question, chrono.chronoOn, limitMs, subject, streak, general.streakTarget, update, goNext],
  );

  // Chrono.
  useEffect(() => {
    if (phase.kind !== 'question' || !chrono.chronoOn) return;
    const t = setInterval(() => setNow(Date.now()), 100);
    return () => clearInterval(t);
  }, [phase.kind, chrono.chronoOn, question]);

  useEffect(() => {
    if (phase.kind === 'question' && chrono.chronoOn && remainingMs <= 0) submit(question?.kind === 'clock' ? `${hours}:${minutes}` : input, true);
  }, [phase.kind, chrono.chronoOn, remainingMs, submit, input, hours, minutes, question?.kind]);

  // Après une erreur : la correction reste affichée, puis question suivante.
  useEffect(() => {
    if (phase.kind !== 'error') return;
    const t = setTimeout(() => goNext(false), ERROR_DELAY_MS);
    return () => clearTimeout(t);
  }, [phase.kind, goNext]);

  // Dictée : le mot est lu à voix haute à chaque nouvelle question.
  const [peek, setPeek] = useState(false);
  const [noVoice, setNoVoice] = useState(false);
  useEffect(() => {
    setPeek(false);
    if (phase.kind !== 'question' || !question?.speak) return;
    const word = question.speak;
    // Déjà lue pendant l'appui sur « Valider » : on ne la relance pas.
    const t = setTimeout(() => { if (!spokenFor.current) { speak(word); spokenFor.current = 'auto'; } }, 150);
    const check = setTimeout(() => setNoVoice(!hasFrenchVoice()), 800);
    return () => { clearTimeout(t); clearTimeout(check); };
  }, [question, phase.kind]);
  // "Je n'entends rien" : le mot s'affiche 2 secondes.
  useEffect(() => {
    if (!peek) return;
    const t = setTimeout(() => setPeek(false), 2000);
    return () => clearTimeout(t);
  }, [peek]);

  // Le champ texte garde le focus, pour que le clavier du téléphone reste ouvert.
  useEffect(() => {
    if (phase.kind === 'question' && question?.kind === 'text') textRef.current?.focus();
  }, [question, phase.kind]);

  // Saisie de l'heure : les chiffres vont dans la case active ; après 2 chiffres d'heure, on passe aux minutes.
  const clockDigit = useCallback((d: string) => {
    if (clockField === 'h') {
      const next = hours.length < 2 ? hours + d : hours;
      setHours(next);
      if (next.length === 2) setClockField('m');
    } else setMinutes((v) => (v.length < 2 ? v + d : v));
  }, [clockField, hours]);
  const clockBackspace = useCallback(() => {
    if (clockField === 'm' && minutes === '') { setClockField('h'); setHours((v) => v.slice(0, -1)); }
    else if (clockField === 'm') setMinutes((v) => v.slice(0, -1));
    else setHours((v) => v.slice(0, -1));
  }, [clockField, minutes]);
  const submitClock = useCallback(() => { if (hours !== '') submit(`${hours}:${minutes}`, false); }, [hours, minutes, submit]);

  // Clavier de l'ordinateur pour les nombres et l'heure : chiffres, Retour arrière, Entrée (":" ou Tab pour les minutes).
  useEffect(() => {
    if (question?.kind !== 'number' && question?.kind !== 'clock') return;
    const onKey = (e: KeyboardEvent) => {
      if (phase.kind !== 'question') return;
      if (question.kind === 'clock') {
        if (/^\d$/.test(e.key)) clockDigit(e.key);
        else if (e.key === 'Backspace') clockBackspace();
        else if (e.key === ':' || e.key === 'Tab' || e.key === ' ' || e.key === 'h') { e.preventDefault(); setClockField('m'); }
        else if (e.key === 'Enter') submitClock();
        return;
      }
      if (/^\d$/.test(e.key)) setInput((v) => (v.length < MAX_DIGITS ? v + e.key : v));
      else if (e.key === 'Backspace') setInput((v) => v.slice(0, -1));
      else if (e.key === 'Enter' && input !== '') submit(input, false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [phase.kind, input, submit, question?.kind, clockDigit, clockBackspace, submitClock]);

  if (phase.kind === 'won') return <Won phase={phase} cap={general.weeklyCapMinutes} onContinue={() => goNext(true)} onExit={onExit} />;
  if (phase.kind === 'capped') return <Capped balanceAfter={phase.balanceAfter} cap={general.weeklyCapMinutes} onContinue={() => goNext(true)} onExit={onExit} />;

  if (!question) {
    return (
      <Screen>
        <div className="row"><IconButton label="Retour" onClick={onExit}>{Icons.back}</IconButton></div>
        <div className="card center-col">
          <p className="lead">Aucun exercice n’est activé dans cette matière.</p>
          <p className="muted">Demande à un parent de choisir le programme dans les réglages.</p>
        </div>
      </Screen>
    );
  }

  const isError = phase.kind === 'error';
  const ttsMissing = !!question.speak && !canSpeak();

  return (
    <Screen>
      <div className="row">
        <IconButton label="Arrêter la partie" onClick={onExit}>{Icons.close}</IconButton>
        <Stars count={streak.count} total={general.streakTarget} />
      </div>

      {isError ? (
        <section className="card card--error center-col" aria-live="assertive">
          <div className="error-title">{phase.timeout ? 'Temps écoulé !' : 'Pas tout à fait…'}</div>
          {question.kind === 'text' && <div className="muted small">{question.label}{question.instruction && !question.speak ? ` · ${question.instruction}` : ''}</div>}
          {!phase.timeout && phase.given.trim() !== '' && <div className="struck">{question.kind === 'clock' ? phase.given.replace(':', ' h ') : phase.given}</div>}
          {question.kind === 'number' ? (
            <>
              {question.instruction && <div className="instruction">{question.instruction}</div>}
              <div className={`${question.numBefore ?? ''}${question.numAfter ?? ''}`.length > 7 ? 'question question--long' : 'question'}>{question.numBefore} <span className="good">{question.answers[0]}</span> {question.numAfter}</div>
            </>
          ) : question.kind === 'clock' && question.clock ? (
            <>
              <ClockFace h={question.clock.h} m={question.clock.m} size={150} />
              <div className="solution good">{question.solution}</div>
            </>
          ) : (
            <div className="solution good">{question.solution}</div>
          )}
          <div className="muted">Retiens-le bien, il reviendra bientôt.</div>
        </section>
      ) : (
        <section className="card center-col">
          <div className="q-head">
            <span className={`tag ${SUBJECT_TAG[subject]}`}>{question.label}</span>
            {chrono.chronoOn ? <TimerRing size={52} fraction={remainingMs / limitMs} seconds={Math.ceil(remainingMs / 1000)} /> : <span className="muted small">Sans chrono</span>}
          </div>
          {question.instruction && <div className="instruction">{question.instruction}</div>}
          {question.speak && (
            <button type="button" className="speak-btn" aria-label="Écouter le mot" onClick={() => speak(question.speak!, { fromTap: true })}>
              <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9z" /><path d="M16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11" /></svg>
            </button>
          )}
          {question.speak && !ttsMissing && (
            peek
              ? <div className="big-word">{question.speak}</div>
              : <button type="button" className="link-btn" onClick={() => setPeek(true)}>Je n’entends rien : afficher le mot 2 secondes</button>
          )}
          {question.speak && !ttsMissing && isAppleTouch() && (
            <div className="muted small">Pas de son&#8239;? Désactive le mode silencieux (bouton sur le côté du téléphone).</div>
          )}
          {question.speak && !ttsMissing && noVoice && <div className="notice small">Aucune voix française trouvée sur cet appareil. Vérifiez le volume, ou utilisez « afficher le mot ».</div>}
          {ttsMissing && <div className="notice">Lecture vocale indisponible sur cet appareil : le mot est <strong>{question.speak}</strong>.</div>}
          {question.kind === 'number' && (
            <div className={`${question.numBefore ?? ''}${question.numAfter ?? ''}`.length > 7 ? 'question question--long' : 'question'} aria-live="polite">
              {question.numBefore} <span className="answer-slot">{input}<span className="caret">|</span></span> {question.numAfter}
            </div>
          )}
          {question.kind === 'clock' && question.clock && (
            <>
              <ClockFace h={question.clock.h} m={question.clock.m} size={200} />
              <div className="clock-input">
                <button type="button" className={clockField === 'h' ? 'clock-box clock-box--on' : 'clock-box'} aria-label="Heures" onClick={() => setClockField('h')}>{hours}{clockField === 'h' && <span className="caret">|</span>}</button>
                <span>h</span>
                <button type="button" className={clockField === 'm' ? 'clock-box clock-box--on' : 'clock-box'} aria-label="Minutes" onClick={() => setClockField('m')}>{minutes}{clockField === 'm' && <span className="caret">|</span>}</button>
                <span>min</span>
              </div>
            </>
          )}
          {question.kind === 'text' && question.big && <div className="big-word">{question.big}</div>}
          <div className="muted small">
            {streak.count > 0 ? `${streak.count} d’affilée, encore ${general.streakTarget - streak.count} !` : `${general.streakTarget} d’affilée pour gagner ${formatMinutes(general.minutesPerSeries)}`}
          </div>
        </section>
      )}

      {isError && <div className="notice">Le compteur repart à 0. Ton record reste <strong>{state.records[subject]}</strong>.</div>}

      {question.kind === 'text' && (
        <form className="text-answer" onSubmit={(e) => { e.preventDefault(); if (phase.kind === 'question' && input.trim() !== '') submit(input, false); }}>
          <label className="text-answer__line">
            {question.before && <span className="text-answer__before">{question.before}</span>}
            <input
              ref={textRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              readOnly={isError}
              aria-label="Ta réponse"
              autoComplete="off"
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
              enterKeyHint="done"
              lang={subject === 'anglais' ? 'en' : 'fr'}
            />
          </label>
          <button type="submit" className="btn btn--primary" disabled={isError || input.trim() === ''}>Valider</button>
        </form>
      )}

      <div className="grow" />
      {question.kind === 'clock' && (
        <Keypad compact disabled={isError} onDigit={clockDigit} onBackspace={clockBackspace} onOk={submitClock} />
      )}
      {question.kind === 'number' && (
        <Keypad
          disabled={isError}
          onDigit={(d) => setInput((v) => (v.length < MAX_DIGITS ? v + d : v))}
          onBackspace={() => setInput((v) => v.slice(0, -1))}
          onOk={() => input !== '' && submit(input, false)}
        />
      )}
    </Screen>
  );
}

function Won({ phase, cap, onContinue, onExit }: { phase: Extract<Phase, { kind: 'won' }>; cap: number; onContinue: () => void; onExit: () => void }) {
  return (
    <Screen>
      <div className="center-col celebrate">
        <div className="badge-star"><Star filled size={88} /></div>
        <h1 className="title">Bravo, 10 sur 10 d’affilée&#8239;!</h1>
        <p className="lead">{formatMinutes(phase.granted)} ajoutées à ton temps de jeu</p>
        <div className="card card--dashed wallet-change">
          <div><div className="muted small">Temps de jeu</div><div className="wallet__amount">{formatMinutes(phase.balanceAfter)}</div></div>
        </div>
        <p className="muted small">Cette semaine&#8239;: {formatMinutes(phase.weekAfter)} gagnées sur {formatMinutes(cap)}</p>
      </div>
      <div className="grow" />
      <button type="button" className="btn btn--primary" onClick={onContinue}>Continuer</button>
      <button type="button" className="btn" onClick={onExit}>J’arrête pour aujourd’hui</button>
    </Screen>
  );
}

function Capped({ balanceAfter, cap, onContinue, onExit }: { balanceAfter: number; cap: number; onContinue: () => void; onExit: () => void }) {
  return (
    <Screen>
      <div className="center-col celebrate">
        <div className="badge-star"><Star filled size={88} /></div>
        <h1 className="title">Bravo, tu as gagné tout ton temps de la semaine&#8239;!</h1>
        <p className="lead">Nouvelles minutes à gagner dès lundi.</p>
        <div className="card wallet-change">
          <div className="row"><span className="muted">Gagné cette semaine</span><strong>{formatMinutes(cap)} / {formatMinutes(cap)}</strong></div>
          <div className="row"><span className="muted">Temps de jeu</span><strong>{formatMinutes(balanceAfter)}</strong></div>
        </div>
        <p className="muted">Tu peux continuer à t’entraîner : tes progrès comptent, mais sans gagner de minutes.</p>
      </div>
      <div className="grow" />
      <button type="button" className="btn btn--primary" onClick={onContinue}>S’entraîner quand même</button>
      <button type="button" className="btn" onClick={onExit}>Retour à l’accueil</button>
    </Screen>
  );
}
