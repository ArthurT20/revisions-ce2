// Accueil enfant : choix de la matière, meilleure série, temps de jeu à utiliser, semaine.

import { useApp } from '../state/AppContext';
import { formatMinutes, weekDays } from '../domain/dates';
import { balance, earnedPerDay, earnedThisWeek } from '../domain/wallet';
import { Icons, IconButton, Screen, Star } from '../components/ui';
import { questionIds } from '../domain/questions';
import { primeSpeech } from '../components/speech';
import type { Subject } from '../domain/types';

const DAY_LETTERS = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];

export function Home({ onPlay, onSwitchProfile }: { onPlay: (s: Subject) => void; onSwitchProfile: () => void }) {
  const { state } = useApp();
  const now = new Date();
  const { general } = state.settings;
  const bal = balance(state.ledger);
  const week = earnedThisWeek(state.ledger, now);
  const perDay = earnedPerDay(state.ledger, now);
  const todayIndex = (now.getDay() + 6) % 7;
  const active = (subject: Subject) => questionIds(state, subject).length > 0;
  const dateLabel = now.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });

  return (
    <Screen lined>
      <div className="row row--top">
        <div>
          <div className="muted">{dateLabel.charAt(0).toUpperCase() + dateLabel.slice(1)}</div>
          <h1 className="title">Bonjour {state.settings.childName}</h1>
        </div>
        <IconButton label="Changer de profil" onClick={onSwitchProfile}>{Icons.lock}</IconButton>
      </div>

      <section className="stack-sm">
        <h2 className="label">Que veux-tu réviser ?</h2>
        <div className="subjects">
          {([
            ['maths', 'Maths', Icons.maths, 'subject--maths'],
            ['francais', 'Français', Icons.book, 'subject--fr'],
            ['anglais', 'Anglais', Icons.english, 'subject--en'],
          ] as const).map(([subject, name, icon, cls]) => (
            <button type="button" key={subject} className={`subject ${cls}`} disabled={!active(subject)} onClick={() => { primeSpeech(); onPlay(subject); }}>
              <span className="subject__icon">{icon}</span>
              <span className="subject__name">{name}</span>
              {!active(subject) && <span className="subject__soon">Rien d’activé</span>}
            </button>
          ))}
        </div>
      </section>

      <section className="card stack-sm">
        <h2 className="label label--icon"><Star filled size={20} /> Meilleure série</h2>
        <div className="records">
          <div><div className="muted small">Maths</div><div className="big-number">{state.records.maths}</div></div>
          <div><div className="muted small">Français</div><div className="big-number">{state.records.francais}</div></div>
          <div><div className="muted small">Anglais</div><div className="big-number">{state.records.anglais}</div></div>
        </div>
      </section>

      <section className="card card--dashed stack-sm">
        <div className="wallet">
          <span className="wallet__icon">{Icons.gamepad}</span>
          <div>
            <div className="muted small">Temps de jeu vidéo à utiliser</div>
            <div className="wallet__amount">{formatMinutes(bal)}</div>
          </div>
        </div>
        <div className="bar"><div style={{ width: `${Math.min(100, (week / general.weeklyCapMinutes) * 100)}%` }} /></div>
        <div className="muted small">{formatMinutes(week)} gagnées sur {formatMinutes(general.weeklyCapMinutes)} cette semaine</div>
      </section>

      <section className="stack-sm">
        <h2 className="label">Ma semaine</h2>
        <div className="week">
          {weekDays(now).map((d, i) => (
            <div key={d.toISOString()} className="week__day">
              <span className={i === todayIndex ? 'week__letter week__letter--today' : 'week__letter'}>{DAY_LETTERS[i]}</span>
              <span className={perDay[i] > 0 ? 'week__dot week__dot--on' : i === todayIndex ? 'week__dot week__dot--today' : 'week__dot'}>
                {perDay[i] > 0 ? perDay[i] : ''}
              </span>
            </div>
          ))}
        </div>
      </section>
    </Screen>
  );
}
