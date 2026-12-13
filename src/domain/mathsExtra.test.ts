import { describe, expect, it } from 'vitest';
import { defaultState } from './defaults';
import { clockIds, conversionIds, conversionPrompt, isCorrectClock, mentalIds, mentalPrompt } from './mathsExtra';

const m = defaultState().settings.maths;
const on = { ...m, mental: { ...m.mental, on: true }, conversions: { ...m.conversions, on: true }, clock: { ...m.clock, on: true } };

describe('maths complémentaires', () => {
  it('désactivés par défaut', () => {
    expect(mentalIds(m)).toEqual([]);
    expect(conversionIds(m)).toEqual([]);
    expect(clockIds(m)).toEqual([]);
  });

  it('calcul mental', () => {
    const ids = mentalIds(on);
    expect(ids).toContain('mm:c100:37');
    expect(mentalPrompt('mm:c100:37')).toMatchObject({ before: '37 +', after: '= 100', answer: 63 });
    expect(mentalPrompt('mm:dbl:24')!.answer).toBe(48);
    expect(mentalPrompt('mm:half:36')!.answer).toBe(18);
    const sub = mentalIds({ ...on, mental: { on: true, types: ['sub'], max: 100 } });
    for (const id of sub) expect(mentalPrompt(id)!.answer).toBeGreaterThanOrEqual(0);
    const add20 = mentalIds({ ...on, mental: { on: true, types: ['add'], max: 20 } });
    for (const id of add20) expect(mentalPrompt(id)!.answer).toBeLessThanOrEqual(20);
  });

  it('conversions', () => {
    expect(conversionIds(on)).toContain('cv:cm-m:4');
    expect(conversionPrompt('cv:m-cm:3')).toMatchObject({ before: '3 m =', after: 'cm', answer: 300 });
    expect(conversionPrompt('cv:min-h:2')).toMatchObject({ before: '120 min =', after: 'h', answer: 2 });
    expect(conversionPrompt('cv:hm-min:1:30')!.answer).toBe(90);
  });

  it('lecture de l’heure', () => {
    expect(clockIds(on)).toHaveLength(48); // 12 heures × 4 quarts
    expect(isCorrectClock('3', '45', 3, 45)).toBe(true);
    expect(isCorrectClock('15', '45', 3, 45)).toBe(true);
    expect(isCorrectClock('12', '0', 12, 0)).toBe(true);
    expect(isCorrectClock('0', '00', 12, 0)).toBe(true);
    expect(isCorrectClock('4', '45', 3, 45)).toBe(false);
    expect(isCorrectClock('3', '', 3, 0)).toBe(true);
    expect(isCorrectClock('', '45', 3, 45)).toBe(false);
  });
});
