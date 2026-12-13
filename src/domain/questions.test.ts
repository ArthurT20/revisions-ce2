import { describe, expect, it } from 'vitest';
import { defaultState } from './defaults';
import { buildQuestion, isCorrectText, questionIds } from './questions';

const s = defaultState();
const fixed = (v: number) => () => v;

describe('questions de français', () => {
  it('génère conjugaison + invariables + accords à partir des réglages', () => {
    const ids = questionIds(s, 'francais');
    expect(ids.filter((i) => i.startsWith('conj:present:')).length).toBe(30); // 5 verbes × 6 personnes
    expect(ids).toContain('inv:beaucoup');
    expect(ids).toContain('pl:un cheval');
    expect(ids).toContain('fem:il est petit');
  });

  it('conjugaison : pronom, réponse et correction', () => {
    const q = buildQuestion('conj:present:prendre:3', s)!;
    expect(q.before).toBe('nous');
    expect(q.instruction).toBe('Verbe prendre');
    expect(isCorrectText('prenons', q)).toBe(true);
    expect(isCorrectText(' Prenons ', q)).toBe(true);
    expect(isCorrectText('prennons', q)).toBe(false);
    expect(q.solution).toBe('nous prenons');
  });

  it('passé composé : accord selon le pronom tiré', () => {
    const st = { ...s, settings: { ...s.settings, francais: { ...s.settings.francais, conjugation: { ...s.settings.francais.conjugation, tenses: ['passe-compose' as const] } } } };
    const elle = buildQuestion('conj:passe-compose:aller:2', st, fixed(0.5))!; // variante du milieu : "elle"
    expect(elle.before).toBe('elle');
    expect(isCorrectText('est allée', elle)).toBe(true);
    expect(isCorrectText('est allé', elle)).toBe(false);
    const je = buildQuestion('conj:passe-compose:faire:0', st)!;
    expect(je.before).toBe('j’');
    expect(je.solution).toBe('j’ai fait');
  });

  it('les accents comptent', () => {
    const q = buildQuestion('inv:déjà', s)!;
    expect(isCorrectText('déjà', q)).toBe(true);
    expect(isCorrectText('deja', q)).toBe(false);
    expect(q.speak).toBe('déjà');
  });

  it('accords', () => {
    const q = buildQuestion('fem:il est gentil', s)!;
    expect(q.before).toBe('elle est');
    expect(isCorrectText('gentille', q)).toBe(true);
    expect(buildQuestion('pl:un cheval', s)!.solution).toBe('des chevaux');
  });

  it('formes saisies à la main par le parent', () => {
    const st = { ...s, settings: { ...s.settings, francais: { ...s.settings.francais, conjugation: { ...s.settings.francais.conjugation, verbs: ['craindre'], custom: { craindre: { present: ['crains', 'crains', 'craint', 'craignons', 'craignez', 'craignent'] } } } } } };
    expect(questionIds(st, 'francais').filter((i) => i.startsWith('conj:'))).toHaveLength(6);
    expect(isCorrectText('craignons', buildQuestion('conj:present:craindre:3', st)!)).toBe(true);
  });
});

describe('questions d’anglais', () => {
  it('thèmes actifs, articles et majuscules', () => {
    const ids = questionIds(s, 'anglais');
    expect(ids).toContain('en:animaux:le chat');
    expect(ids.some((i) => i.startsWith('en:mois:'))).toBe(false);
    const q = buildQuestion('en:animaux:le chat', s)!;
    expect(isCorrectText('cat', q)).toBe(true);
    expect(isCorrectText('a cat', q)).toBe(true);
    expect(isCorrectText('Cat', q)).toBe(true);
    expect(isCorrectText('car', q)).toBe(false);
    const day = buildQuestion('en:jours:lundi', s)!;
    expect(isCorrectText('monday', day)).toBe(true);
    const strict = { ...s, settings: { ...s.settings, anglais: { ...s.settings.anglais, caseTolerant: false } } };
    expect(isCorrectText('monday', buildQuestion('en:jours:lundi', strict)!)).toBe(false);
    expect(isCorrectText('gray', buildQuestion('en:couleurs:gris', s)!)).toBe(true);
  });

  it('mots ajoutés et retirés par le parent', () => {
    const st = { ...s, settings: { ...s.settings, anglais: { ...s.settings.anglais, removed: ['en:animaux:le chat'], extraWords: [{ theme: 'animaux', fr: 'la baleine', en: ['whale'] }] } } };
    const ids = questionIds(st, 'anglais');
    expect(ids).not.toContain('en:animaux:le chat');
    expect(isCorrectText('whale', buildQuestion('en:animaux:la baleine', st)!)).toBe(true);
  });
});
