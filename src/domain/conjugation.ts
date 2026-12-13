// Base de conjugaison intégrée : présent, futur, imparfait, passé composé.
//
// - Verbes en -er (1er groupe) : règles, y compris les cas -cer (ç), -ger (ge),
//   e/é + consonne + er (è), appeler/jeter (ll/tt), -yer (i).
// - Verbes en -ir du 2e groupe (finir) : règles.
// - Verbes en -dre réguliers (attendre, vendre…) : règles.
// - Verbes irréguliers courants à l'école : table ci-dessous.
// Un verbe inconnu renvoie null : le parent saisit alors ses formes à la main.
//
// Orthographe : on suit les rectifications de 1990 enseignées à l'école,
// et on accepte aussi l'orthographe traditionnelle quand elle diffère.

export type Tense = 'present' | 'futur' | 'imparfait' | 'passe-compose';
export const TENSES: Tense[] = ['present', 'futur', 'imparfait', 'passe-compose'];
export const TENSE_LABELS: Record<Tense, string> = {
  present: 'Présent',
  futur: 'Futur',
  imparfait: 'Imparfait',
  'passe-compose': 'Passé composé',
};

/** 6 personnes : je, tu, il/elle/on, nous, vous, ils/elles. */
export const PERSON_LABELS = ['je', 'tu', 'il / elle / on', 'nous', 'vous', 'ils / elles'];

/** Pour chaque personne, la liste des réponses acceptées (la première est la forme affichée en correction). */
export type Forms = string[][];
export type Conjugation = Record<Tense, Forms>;

const FUTUR_END = ['ai', 'as', 'a', 'ons', 'ez', 'ont'];
const IMPARFAIT_END = ['ais', 'ais', 'ait', 'ions', 'iez', 'aient'];
const AVOIR = ['ai', 'as', 'a', 'avons', 'avez', 'ont'];

/** Verbes conjugués avec l'auxiliaire être au passé composé. */
const ETRE_VERBS = new Set([
  'aller', 'venir', 'revenir', 'devenir', 'arriver', 'partir', 'entrer', 'rentrer', 'sortir',
  'monter', 'descendre', 'naître', 'naitre', 'mourir', 'rester', 'retourner', 'tomber',
]);

interface Irregular {
  present: string[];
  futur: string; // radical du futur
  imparfait: string; // radical de l'imparfait
  participe: string;
}

const IRREGULAR: Record<string, Irregular> = {
  être: { present: ['suis', 'es', 'est', 'sommes', 'êtes', 'sont'], futur: 'ser', imparfait: 'ét', participe: 'été' },
  avoir: { present: ['ai', 'as', 'a', 'avons', 'avez', 'ont'], futur: 'aur', imparfait: 'av', participe: 'eu' },
  aller: { present: ['vais', 'vas', 'va', 'allons', 'allez', 'vont'], futur: 'ir', imparfait: 'all', participe: 'allé' },
  faire: { present: ['fais', 'fais', 'fait', 'faisons', 'faites', 'font'], futur: 'fer', imparfait: 'fais', participe: 'fait' },
  dire: { present: ['dis', 'dis', 'dit', 'disons', 'dites', 'disent'], futur: 'dir', imparfait: 'dis', participe: 'dit' },
  venir: { present: ['viens', 'viens', 'vient', 'venons', 'venez', 'viennent'], futur: 'viendr', imparfait: 'ven', participe: 'venu' },
  revenir: { present: ['reviens', 'reviens', 'revient', 'revenons', 'revenez', 'reviennent'], futur: 'reviendr', imparfait: 'reven', participe: 'revenu' },
  devenir: { present: ['deviens', 'deviens', 'devient', 'devenons', 'devenez', 'deviennent'], futur: 'deviendr', imparfait: 'deven', participe: 'devenu' },
  tenir: { present: ['tiens', 'tiens', 'tient', 'tenons', 'tenez', 'tiennent'], futur: 'tiendr', imparfait: 'ten', participe: 'tenu' },
  voir: { present: ['vois', 'vois', 'voit', 'voyons', 'voyez', 'voient'], futur: 'verr', imparfait: 'voy', participe: 'vu' },
  pouvoir: { present: ['peux', 'peux', 'peut', 'pouvons', 'pouvez', 'peuvent'], futur: 'pourr', imparfait: 'pouv', participe: 'pu' },
  vouloir: { present: ['veux', 'veux', 'veut', 'voulons', 'voulez', 'veulent'], futur: 'voudr', imparfait: 'voul', participe: 'voulu' },
  devoir: { present: ['dois', 'dois', 'doit', 'devons', 'devez', 'doivent'], futur: 'devr', imparfait: 'dev', participe: 'dû' },
  savoir: { present: ['sais', 'sais', 'sait', 'savons', 'savez', 'savent'], futur: 'saur', imparfait: 'sav', participe: 'su' },
  prendre: { present: ['prends', 'prends', 'prend', 'prenons', 'prenez', 'prennent'], futur: 'prendr', imparfait: 'pren', participe: 'pris' },
  apprendre: { present: ['apprends', 'apprends', 'apprend', 'apprenons', 'apprenez', 'apprennent'], futur: 'apprendr', imparfait: 'appren', participe: 'appris' },
  comprendre: { present: ['comprends', 'comprends', 'comprend', 'comprenons', 'comprenez', 'comprennent'], futur: 'comprendr', imparfait: 'compren', participe: 'compris' },
  mettre: { present: ['mets', 'mets', 'met', 'mettons', 'mettez', 'mettent'], futur: 'mettr', imparfait: 'mett', participe: 'mis' },
  partir: { present: ['pars', 'pars', 'part', 'partons', 'partez', 'partent'], futur: 'partir', imparfait: 'part', participe: 'parti' },
  sortir: { present: ['sors', 'sors', 'sort', 'sortons', 'sortez', 'sortent'], futur: 'sortir', imparfait: 'sort', participe: 'sorti' },
  dormir: { present: ['dors', 'dors', 'dort', 'dormons', 'dormez', 'dorment'], futur: 'dormir', imparfait: 'dorm', participe: 'dormi' },
  courir: { present: ['cours', 'cours', 'court', 'courons', 'courez', 'courent'], futur: 'courr', imparfait: 'cour', participe: 'couru' },
  lire: { present: ['lis', 'lis', 'lit', 'lisons', 'lisez', 'lisent'], futur: 'lir', imparfait: 'lis', participe: 'lu' },
  écrire: { present: ['écris', 'écris', 'écrit', 'écrivons', 'écrivez', 'écrivent'], futur: 'écrir', imparfait: 'écriv', participe: 'écrit' },
  boire: { present: ['bois', 'bois', 'boit', 'buvons', 'buvez', 'boivent'], futur: 'boir', imparfait: 'buv', participe: 'bu' },
  croire: { present: ['crois', 'crois', 'croit', 'croyons', 'croyez', 'croient'], futur: 'croir', imparfait: 'croy', participe: 'cru' },
  vivre: { present: ['vis', 'vis', 'vit', 'vivons', 'vivez', 'vivent'], futur: 'vivr', imparfait: 'viv', participe: 'vécu' },
  ouvrir: { present: ['ouvre', 'ouvres', 'ouvre', 'ouvrons', 'ouvrez', 'ouvrent'], futur: 'ouvrir', imparfait: 'ouvr', participe: 'ouvert' },
  offrir: { present: ['offre', 'offres', 'offre', 'offrons', 'offrez', 'offrent'], futur: 'offrir', imparfait: 'offr', participe: 'offert' },
  connaître: { present: ['connais', 'connais', 'connaît', 'connaissons', 'connaissez', 'connaissent'], futur: 'connaîtr', imparfait: 'connaiss', participe: 'connu' },
  naître: { present: ['nais', 'nais', 'naît', 'naissons', 'naissez', 'naissent'], futur: 'naîtr', imparfait: 'naiss', participe: 'né' },
  mourir: { present: ['meurs', 'meurs', 'meurt', 'mourons', 'mourez', 'meurent'], futur: 'mourr', imparfait: 'mour', participe: 'mort' },
  recevoir: { present: ['reçois', 'reçois', 'reçoit', 'recevons', 'recevez', 'reçoivent'], futur: 'recevr', imparfait: 'recev', participe: 'reçu' },
  rire: { present: ['ris', 'ris', 'rit', 'rions', 'riez', 'rient'], futur: 'rir', imparfait: 'ri', participe: 'ri' },
  conduire: { present: ['conduis', 'conduis', 'conduit', 'conduisons', 'conduisez', 'conduisent'], futur: 'conduir', imparfait: 'conduis', participe: 'conduit' },
  peindre: { present: ['peins', 'peins', 'peint', 'peignons', 'peignez', 'peignent'], futur: 'peindr', imparfait: 'peign', participe: 'peint' },
};

/** Verbes en -ir du 3e groupe absents de la table : on refuse de deviner. */
const NOT_SECOND_GROUP_IR = new Set(['sentir', 'mentir', 'servir', 'couvrir', 'souffrir', 'cueillir', 'fuir', 'acquérir', 'vêtir', 'bouillir', 'tenir', 'venir']);

const VOWEL_START = /^[aeiouyhâàéèêëîïôöûù]/i;

function uniq(list: string[]): string[] {
  return [...new Set(list)];
}

/** Variante sans accent circonflexe sur i/u (rectifications de 1990 : connait, nait…). */
function withoutCircumflex(word: string): string {
  return word.replace(/î/g, 'i').replace(/û(?!$)/g, 'u');
}

function futurFromStem(stem: string): Forms {
  return FUTUR_END.map((e) => uniq([stem + e, withoutCircumflex(stem + e)]));
}

function imparfaitFromStem(stem: string): Forms {
  return IMPARFAIT_END.map((e) => {
    let s = stem;
    // ç et ge devant a : commençais, mangeais (mais commencions, mangions).
    if (/a/.test(e[0])) {
      if (s.endsWith('c') && stem.endsWith('c')) s = s.slice(0, -1) + 'ç';
      if (s.endsWith('g')) s = s + 'e';
    }
    return [s + e];
  });
}

/** Participe passé : accords acceptés selon la personne (auxiliaire être). */
function passeCompose(participe: string, auxEtre: boolean): Forms {
  if (!auxEtre) return AVOIR.map((a) => [`${a} ${participe}`]);
  const m = participe;
  const f = participe + 'e';
  const mp = participe.endsWith('s') ? participe : participe + 's';
  const fp = participe + 'es';
  return [
    [`suis ${m}`, `suis ${f}`],
    [`es ${m}`, `es ${f}`],
    [`est ${m}`, `est ${f}`], // il / on : masculin ; elle : féminin (filtré à la question)
    [`sommes ${mp}`, `sommes ${fp}`],
    [`êtes ${mp}`, `êtes ${fp}`, `êtes ${m}`, `êtes ${f}`],
    [`sont ${mp}`, `sont ${fp}`],
  ];
}

function firstGroup(verb: string): Conjugation {
  const stem = verb.slice(0, -2); // mang, commenc, achet, appel, pay
  const presentEnd = ['e', 'es', 'e', 'ons', 'ez', 'ent'];
  const strong = (i: number) => i === 0 || i === 1 || i === 2 || i === 5; // personnes où le radical "change"

  // Radical des formes accentuées (je, tu, il, ils) et du futur.
  let strongStem = stem;
  let futurStem = verb; // mangerai
  let futurAlt: string | null = null;
  // e/é suivi d'une seule consonne (ou ch, gn, consonne + r/l) : achète, préfère, sèche, règne, célèbre.
  const m = stem.match(/^(.*)([eé])(ch|gn|[bcdfgptv][rl]|[bcdfgjklmnpqrstvz])$/);
  if (/^(re)?(appel|jet)$/.test(stem)) {
    strongStem = stem + stem.slice(-1); // appell, jett
    futurStem = strongStem + 'er';
  } else if (/(oy|uy)$/.test(stem)) {
    strongStem = stem.slice(0, -1) + 'i'; // emploi, essui
    futurStem = strongStem + 'er';
  } else if (/ay$/.test(stem)) {
    strongStem = stem; // je paye / je paie : les deux sont acceptés
    futurAlt = stem.slice(0, -1) + 'ier';
  } else if (m) {
    strongStem = m[1] + 'è' + m[3]; // achète, préfère, lève
    futurStem = m[2] === 'e' ? strongStem + 'er' : verb; // achèterai ; préférerai
    if (m[2] === 'é') futurAlt = strongStem + 'er'; // préfèrerai (1990)
  }

  const present: Forms = presentEnd.map((e, i) => {
    const forms = [] as string[];
    let s = strong(i) ? strongStem : stem;
    if (i === 3) {
      if (stem.endsWith('c')) s = stem.slice(0, -1) + 'ç';
      if (stem.endsWith('g')) s = stem + 'e';
    }
    forms.push(s + e);
    if (/ay$/.test(stem) && strong(i)) forms.push(stem.slice(0, -1) + 'i' + e); // paie
    return uniq(forms);
  });

  const futur: Forms = FUTUR_END.map((e) => uniq([futurStem + e, ...(futurAlt ? [futurAlt + e] : [])]));
  const imparfait = imparfaitFromStem(stem);
  return { present, futur, imparfait, 'passe-compose': passeCompose(stem + 'é', ETRE_VERBS.has(verb)) };
}

function secondGroup(verb: string): Conjugation {
  const stem = verb.slice(0, -2); // fin
  const present = ['is', 'is', 'it', 'issons', 'issez', 'issent'].map((e) => [stem + e]);
  return {
    present,
    futur: futurFromStem(verb),
    imparfait: imparfaitFromStem(stem + 'iss'),
    'passe-compose': passeCompose(stem + 'i', ETRE_VERBS.has(verb)),
  };
}

function regularDre(verb: string): Conjugation {
  const stem = verb.slice(0, -2); // attend
  const present = ['s', 's', '', 'ons', 'ez', 'ent'].map((e) => [stem + e]);
  return {
    present,
    futur: futurFromStem(verb.slice(0, -1)), // attendr
    imparfait: imparfaitFromStem(stem),
    'passe-compose': passeCompose(stem + 'u', ETRE_VERBS.has(verb)),
  };
}

function fromIrregular(verb: string, v: Irregular): Conjugation {
  return {
    present: v.present.map((f) => uniq([f, withoutCircumflex(f)])),
    futur: futurFromStem(v.futur),
    imparfait: imparfaitFromStem(v.imparfait),
    'passe-compose': passeCompose(v.participe, ETRE_VERBS.has(verb)),
  };
}

/** Conjugue un verbe à l'infinitif, ou renvoie null si la base ne le connaît pas. */
export function conjugate(infinitive: string): Conjugation | null {
  const verb = infinitive.trim().toLowerCase();
  if (/^(se |s'|s’)/.test(verb)) return null; // verbes pronominaux : saisie manuelle
  if (IRREGULAR[verb]) return fromIrregular(verb, IRREGULAR[verb]);
  const alias = verb.replace(/i/g, 'î');
  if (verb.endsWith('aitre') && IRREGULAR[alias]) return fromIrregular(alias, IRREGULAR[alias]);
  if (!/^[a-zàâçéèêëîïôûùüÿœ-]+$/.test(verb)) return null;
  if (verb.endsWith('er') && verb.length > 2) return firstGroup(verb);
  if (verb.endsWith('ir') && !NOT_SECOND_GROUP_IR.has(verb) && !/(venir|tenir|vrir|frir|tir|mir|vir|courir|mourir)$/.test(verb)) return secondGroup(verb);
  if (/[aeo]ndre$|rdre$/.test(verb) && !verb.endsWith('prendre')) return regularDre(verb);
  return null;
}

/** Vrai si le verbe se conjugue avec être (pour l'accord au féminin). */
export function usesEtre(infinitive: string): boolean {
  return ETRE_VERBS.has(infinitive.trim().toLowerCase());
}

/** Pronom à afficher avant le trou, avec élision : "j'" devant voyelle. */
export function displayPronoun(person: number, variant: string, firstAnswer: string): string {
  if (person === 0) return VOWEL_START.test(firstAnswer) ? 'j’' : 'je';
  return variant;
}

/** Variantes de pronoms tirées au hasard pour les 3es personnes. */
export const PRONOUN_VARIANTS: string[][] = [['je'], ['tu'], ['il', 'elle', 'on'], ['nous'], ['vous'], ['ils', 'elles']];

/**
 * Réponses acceptées pour une personne et un pronom donnés.
 * Au passé composé avec être : "il" et "on" au masculin, "elle" au féminin,
 * "ils" au masculin pluriel, "elles" au féminin pluriel.
 */
export function acceptedFor(forms: Forms, tense: Tense, person: number, pronoun: string, etre: boolean): string[] {
  const list = forms[person] ?? [];
  if (tense !== 'passe-compose' || !etre) return list;
  if (pronoun === 'il') return [list[0]];
  if (pronoun === 'on') return list.slice(0, 1).concat(list[0].replace(/^est (\S+)$/, 'est $1s'));
  if (pronoun === 'elle') return [list[1] ?? list[0]];
  if (pronoun === 'ils') return [list[0]];
  if (pronoun === 'elles') return [list[1] ?? list[0]];
  return list;
}
