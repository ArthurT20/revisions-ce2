import { describe, expect, it } from 'vitest';
import { dayKey, formatMinutes, startOfWeek } from './dates';
import { emptyMastery, pickNext, updateMastery } from './mastery';
import { isCorrectNumber, multiplicationFact, multiplicationIds } from './maths';
import { applyAnswer } from './streak';
import type { Mastery } from './types';
import { balance, earnEntry, earnedThisWeek, minutesToGrant, spendEntry } from './wallet';

const at = (d: Date) => ({ day: dayKey(d), at: d.toISOString() });

describe('maths', () => {
  it('génère 10 faits par table active', () => {
    expect(multiplicationIds([2, 3, 4, 5, 6])).toHaveLength(50);
    expect(multiplicationIds([12])).toContain('mul:12:10');
  });

  it('pose la multiplication dans un sens ou dans l’autre', () => {
    expect(multiplicationFact('mul:6:8', () => 0.9).prompt).toBe('6 × 8');
    expect(multiplicationFact('mul:6:8', () => 0.1).prompt).toBe('8 × 6');
    expect(multiplicationFact('mul:6:8').answer).toBe('48');
  });

  it('vérifie la réponse', () => {
    expect(isCorrectNumber('48', '48')).toBe(true);
    expect(isCorrectNumber(' 48 ', '48')).toBe(true);
    expect(isCorrectNumber('', '48')).toBe(false);
    expect(isCorrectNumber('42', '48')).toBe(false);
  });
});

describe('maîtrise', () => {
  const d1 = new Date(2026, 11, 14, 10);
  const d2 = new Date(2026, 11, 15, 10);

  it('une erreur passe le fait à "à retravailler"', () => {
    const m = updateMastery(undefined, { correct: false, inTime: true, fast: false, ...at(d1) });
    expect(m.level).toBe('weak');
    expect(m.errors).toBe(1);
  });

  it('2 bonnes réponses de suite passent le fait "en cours"', () => {
    let m = updateMastery(undefined, { correct: true, inTime: true, fast: false, ...at(d1) });
    expect(m.level).toBe('new');
    m = updateMastery(m, { correct: true, inTime: true, fast: false, ...at(d1) });
    expect(m.level).toBe('learning');
  });

  it('3 réponses rapides sur 2 jours rendent le fait "maîtrisé"', () => {
    const fast = (d: Date) => ({ correct: true, inTime: true, fast: true, ...at(d) });
    let m = updateMastery(undefined, fast(d1));
    m = updateMastery(m, fast(d1));
    m = updateMastery(m, fast(d1));
    expect(m.level).toBe('learning'); // un seul jour
    m = updateMastery(m, fast(d2));
    expect(m.level).toBe('mastered');
    m = updateMastery(m, { correct: false, inTime: true, fast: false, ...at(d2) });
    expect(m.level).toBe('weak');
  });

  it('une réponse juste mais hors délai compte comme à retravailler', () => {
    const m = updateMastery(emptyMastery(), { correct: true, inTime: false, fast: false, ...at(d1) });
    expect(m.level).toBe('weak');
    expect(m.errors).toBe(0);
  });

  it('le tirage favorise les faits à retravailler', () => {
    const ids = multiplicationIds([2, 3, 4, 5, 6]);
    const mastery: Record<string, Mastery> = Object.fromEntries(ids.map((id) => [id, { ...emptyMastery(), level: 'mastered' }]));
    mastery['mul:6:8'] = { ...emptyMastery(), level: 'weak' };
    let weakHits = 0;
    let seed = 1;
    const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 2000; i++) if (pickNext(ids, mastery, null, rand) === 'mul:6:8') weakHits++;
    // 55 / (55 + 10) ≈ 85 % des tirages
    expect(weakHits / 2000).toBeGreaterThan(0.75);
  });

  it('ne repose pas le même fait deux fois de suite', () => {
    const ids = ['a', 'b'];
    for (let i = 0; i < 50; i++) expect(pickNext(ids, {}, 'a')).toBe('b');
  });
});

describe('série', () => {
  it('10 d’affilée gagne et remet à 0 ; une erreur remet à 0', () => {
    let s = { count: 0, best: 0 };
    for (let i = 0; i < 9; i++) {
      const o = applyAnswer(s, true, 10);
      expect(o.kind).toBe('continue');
      s = o.state;
    }
    const won = applyAnswer(s, true, 10);
    expect(won.kind).toBe('won');
    expect(won.state).toEqual({ count: 0, best: 10 });
    const reset = applyAnswer({ count: 7, best: 7 }, false, 10);
    expect(reset).toEqual({ kind: 'reset', state: { count: 0, best: 7 } });
  });
});

describe('tirelire', () => {
  const now = new Date(2026, 11, 16, 18); // mercredi
  it('respecte le plafond hebdomadaire', () => {
    expect(minutesToGrant(85, 5, 90)).toBe(5);
    expect(minutesToGrant(88, 5, 90)).toBe(2);
    expect(minutesToGrant(90, 5, 90)).toBe(0);
  });

  it('compte les gains de la semaine depuis lundi', () => {
    const lastSunday = new Date(2026, 11, 13, 20);
    const ledger = [earnEntry(5, 'maths', lastSunday), earnEntry(5, 'maths', now), spendEntry(15, now)];
    expect(earnedThisWeek(ledger, now)).toBe(5);
    expect(balance([earnEntry(20, 'maths', now), spendEntry(15, now)])).toBe(5);
  });

  it('la semaine commence le lundi', () => {
    expect(dayKey(startOfWeek(now))).toBe('2026-12-14');
    expect(dayKey(startOfWeek(new Date(2026, 11, 20)))).toBe('2026-12-14'); // dimanche
  });

  it('formate les minutes', () => {
    expect(formatMinutes(25)).toBe('25 min');
    expect(formatMinutes(90)).toBe('1h30');
    expect(formatMinutes(120)).toBe('2h');
  });
});
