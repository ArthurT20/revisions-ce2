// Contenus de départ, modifiables par le parent dans les réglages.

/** Mots invariables courants au CE2. */
export const DEFAULT_INVARIABLES = [
  'toujours', 'beaucoup', 'maintenant', 'souvent', 'aussi', 'jamais', 'déjà', 'encore',
  'très', 'trop', 'bientôt', 'ensuite', 'alors', 'pendant', 'avant', 'après',
  'depuis', 'devant', 'derrière', 'pourquoi', 'comment', 'hier', 'demain', 'longtemps',
];

/** Une paire "mot de départ → mot attendu" pour les accords. */
export interface Pair {
  from: string;
  to: string;
}

/** Pluriel des noms : "un cheval" → "chevaux". */
export const DEFAULT_PLURALS: Pair[] = [
  { from: 'un cheval', to: 'chevaux' },
  { from: 'un journal', to: 'journaux' },
  { from: 'un animal', to: 'animaux' },
  { from: 'un bateau', to: 'bateaux' },
  { from: 'un oiseau', to: 'oiseaux' },
  { from: 'un gâteau', to: 'gâteaux' },
  { from: 'un cadeau', to: 'cadeaux' },
  { from: 'un jeu', to: 'jeux' },
  { from: 'un feu', to: 'feux' },
  { from: 'un pneu', to: 'pneus' },
  { from: 'un bijou', to: 'bijoux' },
  { from: 'un genou', to: 'genoux' },
  { from: 'un caillou', to: 'cailloux' },
  { from: 'un hibou', to: 'hiboux' },
  { from: 'un clou', to: 'clous' },
  { from: 'un trou', to: 'trous' },
  { from: 'une souris', to: 'souris' },
  { from: 'un nez', to: 'nez' },
  { from: 'un prix', to: 'prix' },
  { from: 'un travail', to: 'travaux' },
  { from: 'un œil', to: 'yeux' },
  { from: 'un festival', to: 'festivals' },
  { from: 'une fleur', to: 'fleurs' },
  { from: 'un jouet', to: 'jouets' },
];

/** Féminin : adjectifs ("il est petit" → "petite") et noms ("un lion" → "lionne"). */
export const DEFAULT_FEMININES: Pair[] = [
  { from: 'il est petit', to: 'petite' },
  { from: 'il est grand', to: 'grande' },
  { from: 'il est gentil', to: 'gentille' },
  { from: 'il est heureux', to: 'heureuse' },
  { from: 'il est beau', to: 'belle' },
  { from: 'il est nouveau', to: 'nouvelle' },
  { from: 'il est vieux', to: 'vieille' },
  { from: 'il est blanc', to: 'blanche' },
  { from: 'il est doux', to: 'douce' },
  { from: 'il est sportif', to: 'sportive' },
  { from: 'il est gros', to: 'grosse' },
  { from: 'il est bon', to: 'bonne' },
  { from: 'il est léger', to: 'légère' },
  { from: 'il est premier', to: 'première' },
  { from: 'il est long', to: 'longue' },
  { from: 'il est curieux', to: 'curieuse' },
  { from: 'il est joli', to: 'jolie' },
  { from: 'il est content', to: 'contente' },
  { from: 'un lion', to: 'lionne' },
  { from: 'un chien', to: 'chienne' },
  { from: 'un chat', to: 'chatte' },
  { from: 'un acteur', to: 'actrice' },
  { from: 'un boulanger', to: 'boulangère' },
  { from: 'un vendeur', to: 'vendeuse' },
  { from: 'un cousin', to: 'cousine' },
  { from: 'un loup', to: 'louve' },
];

export type Theme = 'nombres' | 'couleurs' | 'jours' | 'mois' | 'animaux' | 'famille' | 'corps' | 'nourriture';

export const THEMES: Theme[] = ['nombres', 'couleurs', 'jours', 'mois', 'animaux', 'famille', 'corps', 'nourriture'];
export const THEME_LABELS: Record<Theme, string> = {
  nombres: 'Nombres',
  couleurs: 'Couleurs',
  jours: 'Jours',
  mois: 'Mois',
  animaux: 'Animaux',
  famille: 'Famille',
  corps: 'Corps',
  nourriture: 'Nourriture',
};

/** Un mot de vocabulaire : français affiché, réponses anglaises acceptées (la première est affichée en correction). */
export interface Word {
  fr: string;
  en: string[];
}

const w = (fr: string, ...en: string[]): Word => ({ fr, en });

export const VOCABULARY: Record<Theme, Word[]> = {
  nombres: [
    w('un', 'one'), w('deux', 'two'), w('trois', 'three'), w('quatre', 'four'), w('cinq', 'five'),
    w('six', 'six'), w('sept', 'seven'), w('huit', 'eight'), w('neuf', 'nine'), w('dix', 'ten'),
    w('onze', 'eleven'), w('douze', 'twelve'), w('treize', 'thirteen'), w('quatorze', 'fourteen'),
    w('quinze', 'fifteen'), w('seize', 'sixteen'), w('dix-sept', 'seventeen'), w('dix-huit', 'eighteen'),
    w('dix-neuf', 'nineteen'), w('vingt', 'twenty'),
  ],
  couleurs: [
    w('rouge', 'red'), w('bleu', 'blue'), w('vert', 'green'), w('jaune', 'yellow'), w('noir', 'black'),
    w('blanc', 'white'), w('orange', 'orange'), w('rose', 'pink'), w('violet', 'purple'),
    w('marron', 'brown'), w('gris', 'grey', 'gray'),
  ],
  jours: [
    w('lundi', 'Monday'), w('mardi', 'Tuesday'), w('mercredi', 'Wednesday'), w('jeudi', 'Thursday'),
    w('vendredi', 'Friday'), w('samedi', 'Saturday'), w('dimanche', 'Sunday'),
  ],
  mois: [
    w('janvier', 'January'), w('février', 'February'), w('mars', 'March'), w('avril', 'April'),
    w('mai', 'May'), w('juin', 'June'), w('juillet', 'July'), w('août', 'August'),
    w('septembre', 'September'), w('octobre', 'October'), w('novembre', 'November'), w('décembre', 'December'),
  ],
  animaux: [
    w('le chat', 'cat'), w('le chien', 'dog'), w('l’oiseau', 'bird'), w('le cheval', 'horse'),
    w('le poisson', 'fish'), w('le lapin', 'rabbit'), w('la souris', 'mouse'), w('la vache', 'cow'),
    w('le cochon', 'pig'), w('le mouton', 'sheep'), w('le lion', 'lion'), w('le tigre', 'tiger'),
    w('l’éléphant', 'elephant'), w('le singe', 'monkey'), w('le serpent', 'snake'), w('l’ours', 'bear'),
    w('le canard', 'duck'), w('la poule', 'hen', 'chicken'), w('la grenouille', 'frog'), w('l’araignée', 'spider'),
  ],
  famille: [
    w('la mère', 'mother', 'mum', 'mom'), w('le père', 'father', 'dad'), w('le frère', 'brother'),
    w('la sœur', 'sister'), w('la grand-mère', 'grandmother', 'grandma', 'granny'),
    w('le grand-père', 'grandfather', 'grandpa'), w('le bébé', 'baby'), w('l’oncle', 'uncle'),
    w('la tante', 'aunt'), w('le cousin', 'cousin'), w('le fils', 'son'), w('la fille', 'daughter'),
  ],
  corps: [
    w('la tête', 'head'), w('la main', 'hand'), w('le pied', 'foot'), w('le bras', 'arm'), w('la jambe', 'leg'),
    w('l’œil', 'eye'), w('l’oreille', 'ear'), w('le nez', 'nose'), w('la bouche', 'mouth'), w('la dent', 'tooth'),
    w('les cheveux', 'hair'), w('le doigt', 'finger'), w('le ventre', 'tummy', 'belly', 'stomach'),
    w('le dos', 'back'), w('le genou', 'knee'), w('l’épaule', 'shoulder'),
  ],
  nourriture: [
    w('la pomme', 'apple'), w('la banane', 'banana'), w('le pain', 'bread'), w('le lait', 'milk'),
    w('l’eau', 'water'), w('le fromage', 'cheese'), w('l’œuf', 'egg'), w('le gâteau', 'cake'),
    w('le poulet', 'chicken'), w('le riz', 'rice'), w('la carotte', 'carrot'), w('la tomate', 'tomato'),
    w('la fraise', 'strawberry'), w('le chocolat', 'chocolate'), w('la glace', 'ice cream', 'ice-cream'),
    w('le biscuit', 'biscuit', 'cookie'), w('le sucre', 'sugar'), w('le jus d’orange', 'orange juice'),
  ],
};
