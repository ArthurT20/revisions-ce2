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
