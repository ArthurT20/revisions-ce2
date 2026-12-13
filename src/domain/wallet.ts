// La tirelire : gains, dépenses (par le parent uniquement) et plafond hebdomadaire.

import { dayKey, startOfWeek, weekDays } from './dates';
import type { LedgerEntry, Subject } from './types';

export function balance(ledger: LedgerEntry[]): number {
  return Math.max(0, ledger.reduce((sum, e) => sum + e.minutes, 0));
}

/** Minutes gagnées par les séries depuis lundi 00:00. */
export function earnedThisWeek(ledger: LedgerEntry[], now: Date): number {
  const start = startOfWeek(now).getTime();
  return ledger
    .filter((e) => e.type === 'earn' && new Date(e.at).getTime() >= start)
    .reduce((sum, e) => sum + e.minutes, 0);
}

/** Minutes gagnées chaque jour de la semaine en cours (lundi → dimanche). */
export function earnedPerDay(ledger: LedgerEntry[], now: Date): number[] {
  const days = weekDays(now).map(dayKey);
  const totals = days.map(() => 0);
  for (const e of ledger) {
    if (e.type !== 'earn') continue;
    const i = days.indexOf(dayKey(new Date(e.at)));
    if (i >= 0) totals[i] += e.minutes;
  }
  return totals;
}

/**
 * Minutes réellement accordées pour une série gagnée, en respectant le plafond.
 * Ex. plafond 90, déjà 88 gagnées, série à 5 → 2 minutes.
 */
export function minutesToGrant(earnedWeek: number, perSeries: number, weeklyCap: number): number {
  return Math.max(0, Math.min(perSeries, weeklyCap - earnedWeek));
}

let counter = 0;
export function newId(now: Date): string {
  counter += 1;
  return `${now.getTime().toString(36)}-${counter}-${Math.random().toString(36).slice(2, 7)}`;
}

export function earnEntry(minutes: number, subject: Subject, now: Date): LedgerEntry {
  return { id: newId(now), at: now.toISOString(), type: 'earn', minutes, subject };
}

export function spendEntry(minutes: number, now: Date): LedgerEntry {
  return { id: newId(now), at: now.toISOString(), type: 'spend', minutes: -Math.abs(minutes) };
}

export function adjustEntry(minutes: number, now: Date): LedgerEntry {
  return { id: newId(now), at: now.toISOString(), type: 'adjust', minutes };
}
