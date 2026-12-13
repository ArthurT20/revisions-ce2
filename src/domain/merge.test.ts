import { describe, expect, it } from 'vitest';
import { defaultState } from './defaults';
import { emptyMastery } from './mastery';
import { mergeStates } from './merge';
import { balance, earnEntry, spendEntry } from './wallet';

const t = (h: number) => new Date(2026, 11, 14, h);

describe('fusion entre appareils', () => {
  it('garde les gains du téléphone et les dépenses de l’ordinateur', () => {
    const base = defaultState();
    const shared = earnEntry(5, 'maths', t(9));
    const phone = { ...base, ledger: [shared, earnEntry(5, 'maths', t(10))] };
    const computer = { ...base, ledger: [shared, spendEntry(5, t(11))] };
    const merged = mergeStates(phone, computer);
    expect(merged.ledger).toHaveLength(3);
    expect(balance(merged.ledger)).toBe(5);
    expect(mergeStates(computer, phone).ledger.map((e) => e.id)).toEqual(merged.ledger.map((e) => e.id));
  });

  it('garde pour chaque calcul la version la plus récente', () => {
    const base = defaultState();
    const old = { ...emptyMastery(), level: 'weak' as const, seen: 3, lastSeen: t(9).toISOString() };
    const recent = { ...emptyMastery(), level: 'learning' as const, seen: 5, lastSeen: t(12).toISOString() };
    const a = { ...base, mastery: { 'mul:6:8': old, 'mul:2:2': old } };
    const b = { ...base, mastery: { 'mul:6:8': recent } };
    const merged = mergeStates(a, b);
    expect(merged.mastery['mul:6:8'].level).toBe('learning');
    expect(merged.mastery['mul:2:2']).toEqual(old);
  });

  it('prend le record le plus haut et les réglages les plus récents', () => {
    const base = defaultState();
    const a = { ...base, records: { maths: 8, francais: 0, anglais: 0 }, settingsUpdatedAt: t(9).toISOString(), settings: { ...base.settings, childName: 'Léo' } };
    const b = { ...base, records: { maths: 6, francais: 3, anglais: 0 }, settingsUpdatedAt: t(10).toISOString(), settings: { ...base.settings, childName: 'Léo', parentCode: '4321' } };
    const merged = mergeStates(a, b);
    expect(merged.records).toEqual({ maths: 8, francais: 3, anglais: 0 });
    expect(merged.settings.parentCode).toBe('4321');
  });

  it('un nouvel appareil jamais configuré prend les réglages du compte', () => {
    const fresh = defaultState();
    const remote = { ...defaultState(), settingsUpdatedAt: t(9).toISOString(), settings: { ...fresh.settings, childName: 'Léo', parentCode: '1234' } };
    expect(mergeStates(fresh, remote).settings.childName).toBe('Léo');
  });
});

describe('remise à zéro', () => {
  it('un appareil pas encore à jour ne ramène pas les anciennes données', async () => {
    const { resetState } = await import('./reset');
    const base = defaultState();
    const old = {
      ...base,
      ledger: [earnEntry(5, 'maths', t(9)), earnEntry(5, 'maths', t(10))],
      mastery: { 'mul:6:8': { ...emptyMastery(), level: 'mastered' as const, seen: 9, lastSeen: t(10).toISOString() } },
      records: { maths: 10, francais: 0, anglais: 0 },
    };
    // L'ordinateur remet tout à zéro à 11 h, puis l'enfant gagne une série à 12 h.
    const reset = resetState(old, { wallet: true, progress: true }, t(11));
    const after = { ...reset, ledger: [earnEntry(5, 'maths', t(12))], records: { maths: 10, francais: 0, anglais: 0 } };
    // Le téléphone, resté sur l'ancienne version, se synchronise.
    const merged = mergeStates(old, after);
    expect(balance(merged.ledger)).toBe(5);
    expect(merged.mastery).toEqual({});
    expect(merged.records.maths).toBe(10); // record refait après la remise à zéro
    expect(mergeStates(after, old).ledger).toEqual(merged.ledger);
  });

  it('on peut remettre à zéro seulement la tirelire', async () => {
    const { resetState } = await import('./reset');
    const base = { ...defaultState(), ledger: [earnEntry(5, 'maths', t(9))], records: { maths: 7, francais: 0, anglais: 0 } };
    const r = resetState(base, { wallet: true, progress: false }, t(10));
    expect(r.ledger).toEqual([]);
    expect(r.records.maths).toBe(7);
    expect(mergeStates(base, r).records.maths).toBe(7);
    expect(balance(mergeStates(base, r).ledger)).toBe(0);
  });
});

describe('mise à niveau des anciennes données', () => {
  it('ajoute les réglages de français et d’anglais à un état de l’étape 1', async () => {
    const { normalizeState } = await import('./defaults');
    const old = { version: 1, settings: { childName: 'Léo', parentCode: '1234', general: { minutesPerSeries: 5, weeklyCapMinutes: 90, streakTarget: 10 }, maths: { chronoOn: false, chronoSeconds: 5, tables: [7] } }, mastery: { 'mul:7:3': { ...emptyMastery() } }, ledger: [], records: { maths: 4, francais: 0, anglais: 0 } };
    const s = normalizeState(old);
    expect(s.settings.maths.tables).toEqual([7]);
    expect(s.settings.maths.chronoOn).toBe(false);
    expect(s.settings.francais.conjugation.verbs).toContain('aller');
    expect(s.settings.anglais.themes.length).toBeGreaterThan(0);
    expect(s.resets).toEqual({ wallet: '', progress: '' });
    expect(Object.keys(s.mastery)).toEqual(['mul:7:3']);
  });
});
