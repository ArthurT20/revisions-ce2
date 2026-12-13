import { describe, expect, it } from 'vitest';
import { acceptedFor, conjugate, displayPronoun } from './conjugation';

const first = (verb: string, tense: Parameters<typeof acceptedFor>[1]) => conjugate(verb)![tense].map((f) => f[0]);

describe('conjugaison', () => {
  it('présent des 5 verbes du programme', () => {
    expect(first('aller', 'present')).toEqual(['vais', 'vas', 'va', 'allons', 'allez', 'vont']);
    expect(first('prendre', 'present')).toEqual(['prends', 'prends', 'prend', 'prenons', 'prenez', 'prennent']);
    expect(first('vouloir', 'present')).toEqual(['veux', 'veux', 'veut', 'voulons', 'voulez', 'veulent']);
    expect(first('pouvoir', 'present')).toEqual(['peux', 'peux', 'peut', 'pouvons', 'pouvez', 'peuvent']);
    expect(first('faire', 'present')).toEqual(['fais', 'fais', 'fait', 'faisons', 'faites', 'font']);
  });

  it('futur et imparfait', () => {
    expect(first('aller', 'futur')).toEqual(['irai', 'iras', 'ira', 'irons', 'irez', 'iront']);
    expect(first('faire', 'imparfait')).toEqual(['faisais', 'faisais', 'faisait', 'faisions', 'faisiez', 'faisaient']);
    expect(first('être', 'imparfait')[0]).toBe('étais');
    expect(first('voir', 'futur')[3]).toBe('verrons');
  });

  it('1er groupe et ses cas particuliers', () => {
    expect(first('chanter', 'present')).toEqual(['chante', 'chantes', 'chante', 'chantons', 'chantez', 'chantent']);
    expect(first('chercher', 'present')[0]).toBe('cherche');
    expect(first('manger', 'present')[3]).toBe('mangeons');
    expect(first('manger', 'imparfait')).toEqual(['mangeais', 'mangeais', 'mangeait', 'mangions', 'mangiez', 'mangeaient']);
    expect(first('commencer', 'present')[3]).toBe('commençons');
    expect(first('commencer', 'imparfait')[0]).toBe('commençais');
    expect(first('acheter', 'present')).toEqual(['achète', 'achètes', 'achète', 'achetons', 'achetez', 'achètent']);
    expect(first('acheter', 'futur')[0]).toBe('achèterai');
    expect(first('appeler', 'present')[0]).toBe('appelle');
    expect(first('appeler', 'present')[3]).toBe('appelons');
    expect(first('jeter', 'futur')[0]).toBe('jetterai');
    expect(first('préférer', 'present')[0]).toBe('préfère');
    expect(conjugate('préférer')!.futur[0]).toEqual(['préférerai', 'préfèrerai']);
    expect(first('nettoyer', 'present')[0]).toBe('nettoie');
    expect(first('nettoyer', 'futur')[0]).toBe('nettoierai');
    expect(conjugate('payer')!.present[0]).toEqual(['paye', 'paie']);
    expect(first('jouer', 'futur')[0]).toBe('jouerai');
  });

  it('2e groupe et verbes en -dre', () => {
    expect(first('finir', 'present')).toEqual(['finis', 'finis', 'finit', 'finissons', 'finissez', 'finissent']);
    expect(first('finir', 'imparfait')[0]).toBe('finissais');
    expect(first('nourrir', 'present')[3]).toBe('nourrissons');
    expect(first('attendre', 'present')).toEqual(['attends', 'attends', 'attend', 'attendons', 'attendez', 'attendent']);
    expect(first('attendre', 'futur')[0]).toBe('attendrai');
    expect(first('répondre', 'passe-compose')[0]).toBe('ai répondu');
  });

  it('passé composé avec avoir et être, accords', () => {
    expect(first('manger', 'passe-compose')).toEqual(['ai mangé', 'as mangé', 'a mangé', 'avons mangé', 'avez mangé', 'ont mangé']);
    const aller = conjugate('aller')!['passe-compose'];
    expect(acceptedFor(aller, 'passe-compose', 2, 'elle', true)).toEqual(['est allée']);
    expect(acceptedFor(aller, 'passe-compose', 2, 'il', true)).toEqual(['est allé']);
    expect(acceptedFor(aller, 'passe-compose', 5, 'elles', true)).toEqual(['sont allées']);
    expect(acceptedFor(aller, 'passe-compose', 0, 'je', true)).toEqual(['suis allé', 'suis allée']);
    expect(first('faire', 'passe-compose')[0]).toBe('ai fait');
    expect(first('pouvoir', 'passe-compose')[2]).toBe('a pu');
  });

  it('élision du pronom et orthographe rectifiée', () => {
    expect(displayPronoun(0, 'je', 'ai mangé')).toBe('j’');
    expect(displayPronoun(0, 'je', 'vais')).toBe('je');
    expect(conjugate('connaître')!.present[2]).toEqual(['connaît', 'connait']);
  });

  it('refuse de deviner un verbe inconnu ou pronominal', () => {
    expect(conjugate('craindre')).toBeNull();
    expect(conjugate('se laver')).toBeNull();
    expect(conjugate('sentir')).toBeNull();
  });
});
