// Petits composants visuels partagés (style "Cahier").

import type { ReactNode } from 'react';

export function Screen({ children, lined = false }: { children: ReactNode; lined?: boolean }) {
  return <main className={lined ? 'screen screen--lined' : 'screen'}>{children}</main>;
}

export function IconButton({ label, onClick, children }: { label: string; onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" className="icon-btn" aria-label={label} onClick={onClick}>
      {children}
    </button>
  );
}

export const Icons = {
  close: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
  ),
  back: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M15 6l-6 6 6 6" /></svg>
  ),
  lock: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2" /><path d="M8 11V7a4 4 0 0 1 8 0v4" /></svg>
  ),
  backspace: (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M21 5H9l-6 7 6 7h12z" /><path d="M17 9l-6 6M11 9l6 6" /></svg>
  ),
  gamepad: (
    <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><rect x="2" y="7" width="20" height="12" rx="3" /><path d="M7 13h2M8 12v2M15 12h.01M17 14h.01" /></svg>
  ),
  maths: (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M6.5 3.5v6M3.5 6.5h6" /><path d="M14.5 6.5h6" /><path d="M4.2 14.7l4.6 4.6M8.8 14.7l-4.6 4.6" /><path d="M14.5 17h6" /><circle cx="17.5" cy="14.2" r="0.6" fill="currentColor" /><circle cx="17.5" cy="19.8" r="0.6" fill="currentColor" /></svg>
  ),
  book: (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 5.5C5.5 4 8.5 4 12 6c3.5-2 6.5-2 9-.5V19c-2.5-1.5-5.5-1.5-9 .5-3.5-2-6.5-2-9-.5z" /><path d="M12 6v13.5" /></svg>
  ),
  english: (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 5h16v11H10l-5 4v-4H4z" /><path d="M8.5 8.5h-2v5h2M6.5 11h1.6M11 13.5v-5l3 5v-5" /></svg>
  ),
  chevron: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6" /></svg>
  ),
};

export function Star({ filled, size = 24 }: { filled: boolean; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M12 2.5l2.9 6 6.6.8-4.9 4.5 1.3 6.5L12 17l-5.9 3.3 1.3-6.5L2.5 9.3l6.6-.8z"
        fill={filled ? '#F2B700' : 'none'}
        stroke={filled ? '#C99400' : '#C5CCDD'}
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function Stars({ count, total }: { count: number; total: number }) {
  return (
    <div className="stars" role="img" aria-label={`${count} bonnes réponses d'affilée sur ${total}`}>
      {Array.from({ length: total }, (_, i) => (
        <Star key={i} filled={i < count} />
      ))}
    </div>
  );
}

/** Anneau de chrono : se vide au fil du temps. */
export function TimerRing({ fraction, seconds, size = 64 }: { fraction: number; seconds: number; size?: number }) {
  const c = 2 * Math.PI * 30;
  return (
    <svg width={size} height={size} viewBox="0 0 72 72" role="img" aria-label={`${seconds} secondes restantes`}>
      <circle cx="36" cy="36" r="30" fill="none" stroke="#E4E9F5" strokeWidth="8" />
      <circle
        cx="36" cy="36" r="30" fill="none"
        stroke={fraction < 0.25 ? '#D64545' : '#2F5BEA'}
        strokeWidth="8" strokeLinecap="round"
        strokeDasharray={`${Math.max(0, fraction) * c} ${c}`}
        transform="rotate(-90 36 36)"
      />
      <text x="36" y="45" textAnchor="middle" fontSize="24" fontWeight="800" fill="#1F2A44">{seconds}</text>
    </svg>
  );
}

export function Switch({ on, label, onChange }: { on: boolean; label: string; onChange: (v: boolean) => void }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label} className={on ? 'switch switch--on' : 'switch'} onClick={() => onChange(!on)}>
      <span />
    </button>
  );
}

export function Stepper({ value, label, onMinus, onPlus }: { value: string; label: string; onMinus: () => void; onPlus: () => void }) {
  return (
    <div className="stepper">
      <button type="button" aria-label={`Moins ${label}`} onClick={onMinus}>−</button>
      <span>{value}</span>
      <button type="button" aria-label={`Plus ${label}`} onClick={onPlus}>+</button>
    </div>
  );
}

/** Pavé numérique à grosses touches. */
export function Keypad({ onDigit, onBackspace, onOk, disabled, compact }: { onDigit: (d: string) => void; onBackspace: () => void; onOk: () => void; disabled?: boolean; compact?: boolean }) {
  return (
    <div className={compact ? 'keypad keypad--compact' : 'keypad'}>
      {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => (
        <button type="button" key={d} disabled={disabled} onClick={() => onDigit(d)}>{d}</button>
      ))}
      <button type="button" className="keypad__muted" aria-label="Effacer" disabled={disabled} onClick={onBackspace}>{Icons.backspace}</button>
      <button type="button" disabled={disabled} onClick={() => onDigit('0')}>0</button>
      <button type="button" className="keypad__ok" disabled={disabled} onClick={onOk}>OK</button>
    </div>
  );
}
