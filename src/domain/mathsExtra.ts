// Calcul mental, conversions et lecture de l'heure.
// Les questions sont générées : le parent choisit seulement les types et la difficulté.

import type { ClockPrecision, ConversionUnit, MathsSettings, MentalType } from './types';

export const MENTAL_LABELS: Record<MentalType, string> = {
  c10: 'Compléments à 10',
  c100: 'Compléments à 100',
  doubles: 'Doubles',
  moities: 'Moitiés',
  add: 'Additions',
  sub: 'Soustractions',
};
export const MENTAL_TYPES = Object.keys(MENTAL_LABELS) as MentalType[];

export const UNIT_LABELS: Record<ConversionUnit, string> = {
  'm-cm': 'm ↔ cm',
  'km-m': 'km ↔ m',
  'kg-g': 'kg ↔ g',
  'h-min': 'h ↔ min',
};
export const UNITS = Object.keys(UNIT_LABELS) as ConversionUnit[];

export const PRECISION_LABELS: Record<ClockPrecision, string> = {
  pile: 'Pile',
  demi: 'Demies',
  quarts: 'Quarts',
  '5min': '5 min',
  minute: 'Minute',
};
export const PRECISIONS = Object.keys(PRECISION_LABELS) as ClockPrecision[];

const range = (from: number, to: number, step = 1) => {
  const out: number[] = [];
  for (let n = from; n <= to; n += step) out.push(n);
  return out;
};

// ---------- Calcul mental ----------

export function mentalIds(m: MathsSettings): string[] {
  if (!m.mental.on) return [];
  const max = m.mental.max;
  const ids: string[] = [];
  for (const t of m.mental.types) {
    if (t === 'c10') ids.push(...range(1, 9).map((n) => `mm:c10:${n}`));
    if (t === 'c100') ids.push(...(max >= 100 ? range(1, 99) : range(10, 90, 10)).map((n) => `mm:c100:${n}`));
    if (t === 'doubles') {
      const ns = max === 20 ? range(1, 10) : max === 100 ? range(1, 50) : [...range(1, 50), ...range(60, 500, 10)];
      ids.push(...ns.map((n) => `mm:dbl:${n}`));
    }
    if (t === 'moities') {
      const ns = max === 20 ? range(2, 20, 2) : max === 100 ? range(2, 100, 2) : [...range(2, 100, 2), ...range(120, 1000, 20)];
      ids.push(...ns.map((n) => `mm:half:${n}`));
    }
    if (t === 'add' || t === 'sub') {
      const pairs: [number, number][] = [];
      if (max === 20) for (const a of range(2, 18)) for (const b of range(1, 9)) { if (a + b <= 20) pairs.push([a, b]); }
      else if (max === 100) for (const a of range(11, 91)) for (const b of range(2, 9)) { if (a + b <= 100) pairs.push([a, b]); }
      else for (const a of range(110, 890, 10)) for (const b of range(20, 90, 10)) { if (a + b <= 1000) pairs.push([a, b]); }
      // Soustraction : (a + b) − b = a, pour garder des résultats positifs.
      ids.push(...pairs.map(([a, b]) => (t === 'add' ? `mm:add:${a}:${b}` : `mm:sub:${a + b}:${b}`)));
    }
  }
  return ids;
}

export interface NumberPrompt {
  instruction?: string;
  before: string;
  after: string;
  answer: number;
  solution: string;
}

export function mentalPrompt(id: string): NumberPrompt | null {
  const [, t, x, y] = id.split(':');
  const a = Number(x);
  const b = Number(y);
  switch (t) {
    case 'c10': return { instruction: 'Complète pour arriver à 10', before: `${a} +`, after: '= 10', answer: 10 - a, solution: `${a} + ${10 - a} = 10` };
    case 'c100': return { instruction: 'Complète pour arriver à 100', before: `${a} +`, after: '= 100', answer: 100 - a, solution: `${a} + ${100 - a} = 100` };
    case 'dbl': return { instruction: `Le double de ${a}`, before: '', after: '', answer: 2 * a, solution: `Le double de ${a} est ${2 * a}` };
    case 'half': return { instruction: `La moitié de ${a}`, before: '', after: '', answer: a / 2, solution: `La moitié de ${a} est ${a / 2}` };
    case 'add': return { before: `${a} + ${b} =`, after: '', answer: a + b, solution: `${a} + ${b} = ${a + b}` };
    case 'sub': return { before: `${a} − ${b} =`, after: '', answer: a - b, solution: `${a} − ${b} = ${a - b}` };
  }
  return null;
}

// ---------- Conversions ----------

export function conversionIds(m: MathsSettings): string[] {
  if (!m.conversions.on) return [];
  const ids: string[] = [];
  for (const u of m.conversions.units) {
    if (u === 'm-cm') ids.push(...range(1, 9).flatMap((n) => [`cv:m-cm:${n}`, `cv:cm-m:${n}`]));
    if (u === 'km-m') ids.push(...range(1, 9).flatMap((n) => [`cv:km-m:${n}`, `cv:m-km:${n}`]));
    if (u === 'kg-g') ids.push(...range(1, 9).flatMap((n) => [`cv:kg-g:${n}`, `cv:g-kg:${n}`]));
    if (u === 'h-min') {
      ids.push(...range(1, 5).flatMap((n) => [`cv:h-min:${n}`, `cv:min-h:${n}`]));
      ids.push(...[1, 2].flatMap((h) => [15, 30, 45].map((mm) => `cv:hm-min:${h}:${mm}`)));
    }
  }
  return ids;
}

export function conversionPrompt(id: string): NumberPrompt | null {
  const [, kind, x, y] = id.split(':');
  const n = Number(x);
  const conv = (from: number, fu: string, to: number, tu: string): NumberPrompt => ({
    before: `${from} ${fu} =`, after: tu, answer: to, solution: `${from} ${fu} = ${to} ${tu}`,
  });
  switch (kind) {
    case 'm-cm': return conv(n, 'm', n * 100, 'cm');
    case 'cm-m': return conv(n * 100, 'cm', n, 'm');
    case 'km-m': return conv(n, 'km', n * 1000, 'm');
    case 'm-km': return conv(n * 1000, 'm', n, 'km');
    case 'kg-g': return conv(n, 'kg', n * 1000, 'g');
    case 'g-kg': return conv(n * 1000, 'g', n, 'kg');
    case 'h-min': return conv(n, 'h', n * 60, 'min');
    case 'min-h': return conv(n * 60, 'min', n, 'h');
    case 'hm-min': {
      const m = Number(y);
      return { before: `${n} h ${m} min =`, after: 'min', answer: n * 60 + m, solution: `${n} h ${m} min = ${n * 60 + m} min` };
    }
  }
  return null;
}

// ---------- Lecture de l'heure ----------

const MINUTES: Record<ClockPrecision, number[]> = {
  pile: [0],
  demi: [0, 30],
  quarts: [0, 15, 30, 45],
  '5min': range(0, 55, 5),
  minute: range(0, 59),
};

export function clockIds(m: MathsSettings): string[] {
  if (!m.clock.on) return [];
  return range(1, 12).flatMap((h) => MINUTES[m.clock.precision].map((mm) => `clk:${h}:${mm}`));
}

export function clockTime(id: string): { h: number; m: number } {
  const [, h, m] = id.split(':');
  return { h: Number(h), m: Number(m) };
}

export function formatClock(h: number, m: number): string {
  return `${h} h ${String(m).padStart(2, '0')}`;
}

/**
 * Vérifie l'heure lue sur l'horloge : l'enfant peut répondre 3 h 45 ou 15 h 45.
 * Les minutes "5" et "05" sont équivalentes.
 */
export function isCorrectClock(hours: string, minutes: string, h: number, m: number): boolean {
  if (hours.trim() === '') return false;
  const hh = Number(hours);
  const mm = minutes.trim() === '' ? 0 : Number(minutes);
  if (!Number.isInteger(hh) || !Number.isInteger(mm)) return false;
  const okHour = hh % 12 === h % 12 && hh >= 0 && hh <= 24;
  return okHour && mm === m;
}
