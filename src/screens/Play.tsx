// Une partie de maths : questions en continu, compteur de 10 d'affilée,
// écran d'erreur, écran de victoire (+5 min) et écran de plafond atteint.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useApp } from '../state/AppContext';
import { dayKey, formatMinutes } from '../domain/dates';
import { FAST_SECONDS } from '../domain/defaults';
import { pickNext, updateMastery } from '../domain/mastery';
import { isCorrectNumber, multiplicationFact, multiplicationIds } from '../domain/maths';
import { applyAnswer } from '../domain/streak';
import type { StreakState } from '../domain/streak';
import type { Fact } from '../domain/types';
import { balance, earnEntry, earnedThisWeek, minutesToGrant } from '../domain/wallet';
import { Icons, IconButton, Keypad, Screen, Star, Stars, TimerRing } from '../components/ui';

type Phase =
  | { kind: 'question' }
  | { kind: 'error'; given: string; timeout: boolean }
  | { kind: 'won'; granted: number; balanceAfter: number; weekAfter: number }
  | { kind: 'capped'; balanceAfter: number };

const ERROR_DELAY_MS = 2500;
const MAX_DIGITS = 3;

export function Play({ onExit }: { onExit: () => void }) {
  const { state, update } = useApp();
  const { maths, general } = state.settings;
  const ids = useMemo(() => multiplicationIds(maths.tables), [maths.tables]);

  const [fact, setFact] = useState<Fact>(() => multiplicationFact(pickNext(ids, state.mastery, null)));
  const [input, setInput] = useState('');
  const [phase, setPhase] = useState<Phase>({ kind: 'question' });
  const [streak, setStreak] = useState<StreakState>({ count: 0, best: state.records.maths });
  const [now, setNow] = useState(() => Date.now());
  const startedAt = useRef(Date.now());
  const answered = useRef(false);

  const limitMs = maths.chronoSeconds * 1000;
  const elapsed = now - startedAt.current;
  const remainingMs = Math.max(0, limitMs - elapsed);

  // Référence à jour de l'état pour le tirage (évite de recréer les callbacks).
  const stateRef = useRef(state);
  stateRef.current = state;

  const nextQuestion = useCallback(() => {
    setFact((prev) => multiplicationFact(pickNext(ids, stateRef.current.mastery, prev.id)));
    setInput('');
    setPhase({ kind: 'question' });
    startedAt.current = Date.now();
    setNow(Date.now());
    answered.current = false;
  }, [ids]);

  const submit = useCallback(
    (given: string, timeout: boolean) => {
      if (answered.current) return;
      answered.current = true;
      const at = new Date();
      const ms = Date.now() - startedAt.current;
      const correct = !timeout && isCorrectNumber(given, fact.answer);
      const inTime = !maths.chronoOn || ms <= limitMs;
      const ok = correct && inTime;
      const fast = ok && ms < FAST_SECONDS.maths * 1000;
      const outcome = applyAnswer(streak, ok, general.streakTarget);
      setStreak(outcome.state);

      // On calcule le nouvel état à partir de l'état courant, puis on l'enregistre.
      const s = stateRef.current;
      const mastery = { ...s.mastery, [fact.id]: updateMastery(s.mastery[fact.id], { correct, inTime, fast, day: dayKey(at), at: at.toISOString() }) };
      const records = { ...s.records, maths: Math.max(s.records.maths, outcome.state.best) };
      let ledger = s.ledger;
      let nextPhase: Phase = { kind: 'error', given, timeout: timeout || !inTime };
      if (outcome.kind === 'continue') nextPhase = { kind: 'question' };
      if (outcome.kind === 'won') {
        const week = earnedThisWeek(s.ledger, at);
        const granted = minutesToGrant(week, s.settings.general.minutesPerSeries, s.settings.general.weeklyCapMinutes);
        if (granted > 0) ledger = [...s.ledger, earnEntry(granted, 'maths', at)];
        const balanceAfter = balance(ledger);
        nextPhase = granted > 0 ? { kind: 'won', granted, balanceAfter, weekAfter: week + granted } : { kind: 'capped', balanceAfter };
      }
      const nextState = { ...s, mastery, records, ledger };
      stateRef.current = nextState;
      update(() => nextState);

      if (nextPhase.kind === 'question') nextQuestion();
      else setPhase(nextPhase);
    },
    [fact, maths.chronoOn, limitMs, streak, general.streakTarget, update, nextQuestion],
  );

  // Chrono : rafraîchit l'affichage et déclenche le temps écoulé.
  useEffect(() => {
    if (phase.kind !== 'question' || !maths.chronoOn) return;
    const t = setInterval(() => setNow(Date.now()), 100);
    return () => clearInterval(t);
  }, [phase.kind, maths.chronoOn, fact]);

  useEffect(() => {
    if (phase.kind === 'question' && maths.chronoOn && remainingMs <= 0) submit(input, true);
  }, [phase.kind, maths.chronoOn, remainingMs, submit, input]);

  // Après une erreur : la bonne réponse reste affichée, puis question suivante.
  useEffect(() => {
    if (phase.kind !== 'error') return;
    const t = setTimeout(nextQuestion, ERROR_DELAY_MS);
    return () => clearTimeout(t);
  }, [phase.kind, nextQuestion]);

  // Clavier de l'ordinateur : chiffres, Retour arrière, Entrée.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (phase.kind !== 'question') return;
      if (/^\d$/.test(e.key)) setInput((v) => (v.length < MAX_DIGITS ? v + e.key : v));
      else if (e.key === 'Backspace') setInput((v) => v.slice(0, -1));
      else if (e.key === 'Enter' && input !== '') submit(input, false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [phase.kind, input, submit]);

  if (phase.kind === 'won') return <Won phase={phase} cap={general.weeklyCapMinutes} onContinue={nextQuestion} onExit={onExit} />;
  if (phase.kind === 'capped') return <Capped balanceAfter={phase.balanceAfter} cap={general.weeklyCapMinutes} onContinue={nextQuestion} onExit={onExit} />;

  const isError = phase.kind === 'error';
  return (
    <Screen>
      <div className="row">
        <IconButton label="Arrêter la partie" onClick={onExit}>{Icons.close}</IconButton>
        <Stars count={streak.count} total={general.streakTarget} />
      </div>

      {isError ? (
        <section className="card card--error center-col" aria-live="assertive">
          <div className="error-title">{phase.timeout ? 'Temps écoulé !' : 'Pas tout à fait…'}</div>
          {!phase.timeout && phase.given !== '' && <div className="struck">{fact.prompt} = {phase.given}</div>}
          <div className="question">{fact.prompt} = <span className="good">{fact.answer}</span></div>
          <div className="muted">Retiens-le bien, il reviendra bientôt.</div>
        </section>
      ) : (
        <section className="card center-col">
          {maths.chronoOn ? (
            <TimerRing fraction={remainingMs / limitMs} seconds={Math.ceil(remainingMs / 1000)} />
          ) : (
            <div className="muted small">Sans chrono</div>
          )}
          <div className="question" aria-live="polite">
            {fact.prompt} = <span className="answer-slot">{input}<span className="caret">|</span></span>
          </div>
          <div className="muted small">
            {streak.count > 0 ? `${streak.count} d’affilée, encore ${general.streakTarget - streak.count} !` : `${general.streakTarget} d’affilée pour gagner ${formatMinutes(general.minutesPerSeries)}`}
          </div>
        </section>
      )}

      {isError && (
        <div className="notice">Le compteur repart à 0. Ton record reste <strong>{state.records.maths}</strong>.</div>
      )}

      <div className="grow" />
      <Keypad
        disabled={isError}
        onDigit={(d) => setInput((v) => (v.length < MAX_DIGITS ? v + d : v))}
        onBackspace={() => setInput((v) => v.slice(0, -1))}
        onOk={() => input !== '' && submit(input, false)}
      />
    </Screen>
  );
}

function Won({ phase, cap, onContinue, onExit }: { phase: Extract<Phase, { kind: 'won' }>; cap: number; onContinue: () => void; onExit: () => void }) {
  return (
    <Screen>
      <div className="center-col celebrate">
        <div className="badge-star"><Star filled size={88} /></div>
        <h1 className="title">Bravo, 10 sur 10 d’affilée !</h1>
        <p className="lead">{formatMinutes(phase.granted)} ajoutées à ton temps de jeu</p>
        <div className="card card--dashed wallet-change">
          <div><div className="muted small">Temps de jeu</div><div className="wallet__amount">{formatMinutes(phase.balanceAfter)}</div></div>
        </div>
        <p className="muted small">Cette semaine : {formatMinutes(phase.weekAfter)} gagnées sur {formatMinutes(cap)}</p>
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
        <h1 className="title">Bravo, tu as gagné tout ton temps de la semaine !</h1>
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
