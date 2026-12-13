// Toutes les questions, quelle que soit la matière.
// Chaque question a un identifiant stable (pour la progression) et se construit
// à partir des réglages actifs : rien n'est écrit en dur dans les écrans.

import {
  PRONOUN_VARIANTS, TENSE_LABELS, acceptedFor, conjugate, displayPronoun, usesEtre,
} from './conjugation';
import type { Forms, Tense } from './conjugation';
import { THEME_LABELS, VOCABULARY } from './content';
import type { Theme } from './content';
import { multiplicationFact, multiplicationIds } from './maths';
import { clockIds, clockTime, conversionIds, conversionPrompt, formatClock, mentalIds, mentalPrompt } from './mathsExtra';
import type { NumberPrompt } from './mathsExtra';
import type { AppState, EnglishWord, Settings, Subject } from './types';

export interface Question {
  id: string;
  subject: Subject;
  /** Saisie au pavé numérique, au clavier, ou heure (heures + minutes). */
  kind: 'number' | 'text' | 'clock';
  /** Étiquette affichée en haut de la question, ex. "Français · présent". */
  label: string;
  /** Consigne, ex. "Verbe prendre" ou "Mets au pluriel". */
  instruction?: string;
  /** Grand texte à lire (ex. "6 × 8" ou "le chat"). */
  big?: string;
  /** Texte avant et après la zone de réponse (ex. "nous" … ). */
  before?: string;
  after?: string;
  /** Texte lu à voix haute (dictée). */
  speak?: string;
  /** Nombres : texte avant et après la case réponse (ex. "37 +" … "= 100"). */
  numBefore?: string;
  numAfter?: string;
  /** Horloge à aiguilles à lire. */
  clock?: { h: number; m: number };
  /** Chrono propre à la question (ex. lecture de l'heure), sinon celui de la matière. */
  timeLimitSeconds?: number;
  /** Réponses acceptées. */
  answers: string[];
  /** Correction affichée en cas d'erreur, ex. "nous prenons". */
  solution: string;
  /** Les majuscules ne comptent pas. */
  caseTolerant: boolean;
  /** En anglais : "a cat" ou "the cat" sont acceptés pour "cat". */
  allowEnglishArticle?: boolean;
}

// ---------- Vérification des réponses écrites ----------

export function normalizeText(s: string, caseTolerant: boolean): string {
  let t = s.normalize('NFC').replace(/[’`´]/g, "'").replace(/\s+/g, ' ').trim();
  if (caseTolerant) t = t.toLowerCase();
  return t;
}

export function isCorrectText(input: string, q: Pick<Question, 'answers' | 'caseTolerant' | 'allowEnglishArticle'>): boolean {
  let given = normalizeText(input, q.caseTolerant);
  if (given === '') return false;
  if (q.allowEnglishArticle) given = given.replace(/^(a|an|the) /i, '');
  return q.answers.some((a) => normalizeText(a, q.caseTolerant) === given);
}

// ---------- Français : conjugaison ----------

/** Formes d'un verbe pour un temps : base intégrée, remplacée par la saisie du parent si elle existe. */
export function verbForms(settings: Settings, verb: string, tense: Tense): Forms | null {
  const custom = settings.francais.conjugation.custom[verb]?.[tense];
  if (custom && custom.length === 6 && custom.every((f) => f.trim() !== '')) {
    return custom.map((f) => f.split('/').map((x) => x.trim()).filter(Boolean));
  }
  return conjugate(verb)?.[tense] ?? null;
}

function conjugationIds(settings: Settings): string[] {
  const c = settings.francais.conjugation;
  if (!c.on) return [];
  const ids: string[] = [];
  for (const tense of c.tenses) {
    for (const verb of c.verbs) {
      if (!verbForms(settings, verb, tense)) continue;
      for (let p = 0; p < 6; p++) ids.push(`conj:${tense}:${verb}:${p}`);
    }
  }
  return ids;
}

function conjugationQuestion(id: string, settings: Settings, random: () => number): Question | null {
  const [, tense, verb, p] = id.split(':') as [string, Tense, string, string];
  const person = Number(p);
  const forms = verbForms(settings, verb, tense);
  if (!forms) return null;
  const variants = PRONOUN_VARIANTS[person];
  const pronoun = variants[Math.floor(random() * variants.length)];
  const answers = acceptedFor(forms, tense, person, pronoun, usesEtre(verb));
  const shown = displayPronoun(person, pronoun, answers[0]);
  return {
    id,
    subject: 'francais',
    kind: 'text',
    label: `Français · ${TENSE_LABELS[tense].toLowerCase()}`,
    instruction: `Verbe ${verb}`,
    before: shown,
    answers,
    solution: shown.endsWith('’') ? `${shown}${answers[0]}` : `${shown} ${answers[0]}`,
    caseTolerant: true,
  };
}

// ---------- Français : mots invariables et accords ----------

function invariableQuestion(word: string): Question {
  return {
    id: `inv:${word}`,
    subject: 'francais',
    kind: 'text',
    label: 'Français · mots invariables',
    instruction: 'Écris le mot que tu entends',
    speak: word,
    answers: [word],
    solution: word,
    caseTolerant: true,
  };
}

function accordQuestion(kind: 'pl' | 'fem', from: string, to: string): Question {
  let before = 'des';
  if (kind === 'fem') before = /^il est /i.test(from) ? 'elle est' : /^un /i.test(from) ? 'une' : 'elle';
  return {
    id: `${kind}:${from}`,
    subject: 'francais',
    kind: 'text',
    label: 'Français · accords',
    instruction: kind === 'pl' ? 'Mets au pluriel' : 'Mets au féminin',
    big: from,
    before,
    answers: to.split('/').map((x) => x.trim()).filter(Boolean),
    solution: `${before} ${to.split('/')[0].trim()}`,
    caseTolerant: true,
  };
}

// ---------- Anglais ----------

export function englishWords(settings: Settings): EnglishWord[] {
  const a = settings.anglais;
  const list: EnglishWord[] = [];
  for (const theme of a.themes) {
    for (const word of VOCABULARY[theme as Theme] ?? []) {
      const id = `en:${theme}:${word.fr}`;
      if (!a.removed.includes(id)) list.push({ theme, fr: word.fr, en: word.en });
    }
    for (const extra of a.extraWords) if (extra.theme === theme) list.push(extra);
  }
  return list;
}

function englishQuestion(word: EnglishWord, settings: Settings): Question {
  return {
    id: `en:${word.theme}:${word.fr}`,
    subject: 'anglais',
    kind: 'text',
    label: `Anglais · ${(THEME_LABELS[word.theme as Theme] ?? word.theme).toLowerCase()}`,
    instruction: 'Comment dit-on en anglais\u202f?',
    big: word.fr,
    answers: word.en,
    solution: `${word.fr} → ${word.en[0]}`,
    caseTolerant: settings.anglais.caseTolerant,
    allowEnglishArticle: true,
  };
}

function numberQuestion(id: string, label: string, p: NumberPrompt): Question {
  return {
    id, subject: 'maths', kind: 'number', label, instruction: p.instruction,
    numBefore: p.before, numAfter: p.after, answers: [String(p.answer)], solution: p.solution, caseTolerant: true,
  };
}

// ---------- Point d'entrée ----------

/** Identifiants de toutes les questions actives pour une matière. */
export function questionIds(state: AppState, subject: Subject): string[] {
  const s = state.settings;
  if (subject === 'maths') {
    const m = s.maths;
    return [...(m.tablesOn ? multiplicationIds(m.tables) : []), ...mentalIds(m), ...conversionIds(m), ...clockIds(m)];
  }
  if (subject === 'francais') {
    const f = s.francais;
    const ids = conjugationIds(s);
    if (f.invariables.on) ids.push(...f.invariables.words.map((w) => `inv:${w}`));
    if (f.accords.on) {
      if (f.accords.plural) ids.push(...f.accords.plurals.map((p) => `pl:${p.from}`));
      if (f.accords.feminine) ids.push(...f.accords.feminines.map((p) => `fem:${p.from}`));
    }
    return [...new Set(ids)];
  }
  return [...new Set(englishWords(s).map((w) => `en:${w.theme}:${w.fr}`))];
}

/** Construit la question pour un identifiant (ou null si elle n'existe plus dans le programme). */
export function buildQuestion(id: string, state: AppState, random: () => number = Math.random): Question | null {
  const s = state.settings;
  const [type] = id.split(':');
  switch (type) {
    case 'mul': {
      const f = multiplicationFact(id, random);
      return { id, subject: 'maths', kind: 'number', label: 'Maths · tables', numBefore: `${f.prompt} =`, numAfter: '', answers: [f.answer], solution: `${f.prompt} = ${f.answer}`, caseTolerant: true };
    }
    case 'mm': {
      const p = mentalPrompt(id);
      return p ? numberQuestion(id, 'Maths · calcul mental', p) : null;
    }
    case 'cv': {
      const p = conversionPrompt(id);
      return p ? numberQuestion(id, 'Maths · conversions', p) : null;
    }
    case 'clk': {
      const t = clockTime(id);
      return {
        id, subject: 'maths', kind: 'clock', label: 'Maths · lire l’heure', instruction: 'Quelle heure est-il\u202f?',
        clock: t, answers: [formatClock(t.h, t.m)], solution: `Il est ${formatClock(t.h, t.m)}`,
        caseTolerant: true, timeLimitSeconds: s.maths.clock.seconds,
      };
    }
    case 'conj':
      return conjugationQuestion(id, s, random);
    case 'inv':
      return invariableQuestion(id.slice(4));
    case 'pl': {
      const p = s.francais.accords.plurals.find((x) => `pl:${x.from}` === id);
      return p ? accordQuestion('pl', p.from, p.to) : null;
    }
    case 'fem': {
      const p = s.francais.accords.feminines.find((x) => `fem:${x.from}` === id);
      return p ? accordQuestion('fem', p.from, p.to) : null;
    }
    case 'en': {
      const w = englishWords(s).find((x) => `en:${x.theme}:${x.fr}` === id);
      return w ? englishQuestion(w, s) : null;
    }
  }
  return null;
}

/** Libellé court d'une question pour l'espace parent (ex. "6 × 8", "nous · prendre (présent)"). */
export function describeId(id: string): string {
  const parts = id.split(':');
  switch (parts[0]) {
    case 'mul': return `${parts[1]} × ${parts[2]}`;
    case 'mm': {
      const p = mentalPrompt(id);
      if (!p) return id;
      return p.before ? `${p.before} ? ${p.after}`.trim() : (p.instruction ?? id);
    }
    case 'cv': return conversionPrompt(id)?.before.replace(/ =$/, '') ?? id;
    case 'clk': return formatClock(Number(parts[1]), Number(parts[2]));
    case 'conj': return `${PRONOUN_VARIANTS[Number(parts[3])].join('/')} · ${parts[2]} (${TENSE_LABELS[parts[1] as Tense].toLowerCase()})`;
    case 'inv': return parts.slice(1).join(':');
    case 'pl': return `${parts.slice(1).join(':')} (pluriel)`;
    case 'fem': return `${parts.slice(1).join(':')} (féminin)`;
    case 'en': return parts.slice(2).join(':');
  }
  return id;
}

export function subjectOf(id: string): Subject {
  const t = id.split(':')[0];
  if (t === 'en') return 'anglais';
  if (t === 'conj' || t === 'inv' || t === 'pl' || t === 'fem') return 'francais';
  return 'maths';
}
