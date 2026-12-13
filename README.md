# Révisions CE2

Application pour réviser les leçons de CE2 par séries courtes et chronométrées.
Chaque série de **10 bonnes réponses d'affilée** rapporte du temps de jeu vidéo,
que le parent retire de la tirelire quand l'enfant joue.

Spécifications et maquettes : voir les documents partagés dans Claude.

## État d'avancement

| Étape | Contenu | État |
| --- | --- | --- |
| 1 | Tables de multiplication, tirelire, plafond hebdomadaire, espace parent, réglages maths, données sur l'appareil | ✅ Livrée |
| 2 | Compte famille et synchronisation smartphone / ordinateur (Supabase) | À faire |
| 3 | Calcul mental, conversions, heure ; conjugaison, mots invariables, accords ; anglais | À faire |

## Lancer en local

Il faut [Node.js](https://nodejs.org) 20 ou plus récent.

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # tests du moteur de jeu
npm run build      # version de production dans dist/
```

Au premier lancement, l'application demande le prénom de l'enfant et un code parent à 4 chiffres.

## Mettre en ligne (gratuit)

L'application est un site statique installable (PWA). Le plus simple :

1. Créer un compte sur [Vercel](https://vercel.com) ou [Netlify](https://netlify.com) avec votre compte GitHub.
2. Importer ce dépôt. Réglages : commande `npm run build`, dossier `dist`.
3. Ouvrir l'adresse obtenue sur le téléphone, puis « Ajouter à l'écran d'accueil ».

> À l'étape 1, les données restent sur l'appareil où l'on joue. La synchronisation arrive à l'étape 2.

## Organisation du code

```
src/
  domain/      règles du jeu, sans interface (testées)
    maths.ts       génération des questions à partir des tables actives
    mastery.ts     niveaux de maîtrise et tirage adaptatif
    streak.ts      compteur de 10 d'affilée
    wallet.ts      tirelire et plafond hebdomadaire
  storage/     stockage (localStorage, puis Supabase)
  state/       état global de l'application
  screens/     écrans : profils, accueil, partie, espace parent
  components/  boutons, pavé numérique, chrono, étoiles
```

### Règles principales

- Chrono réglable ou désactivable par le parent (5 s par défaut en maths).
- Une erreur ou un dépassement du chrono remet le compteur à 0 ; quitter la partie aussi.
- Tirage adaptatif : environ 55 % des questions portent sur les calculs à retravailler.
- Un calcul est « maîtrisé » après 3 bonnes réponses en moins de 3 s, sur 2 jours différents.
- Plafond de minutes gagnables par semaine (1h30 par défaut), du lundi au dimanche.
- Le solde n'est jamais remis à zéro automatiquement ; seul le parent retire des minutes.
