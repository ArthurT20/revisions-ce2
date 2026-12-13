# Révisions CE2

Application pour réviser les leçons de CE2 par séries courtes et chronométrées.
Chaque série de **10 bonnes réponses d'affilée** rapporte du temps de jeu vidéo,
que le parent retire de la tirelire quand l'enfant joue.

Spécifications et maquettes : voir les documents partagés dans Claude.

## État d'avancement

| Étape | Contenu | État |
| --- | --- | --- |
| 1 | Tables de multiplication, tirelire, plafond hebdomadaire, espace parent, réglages maths, données sur l'appareil | ✅ Livrée |
| 2 | Compte famille et synchronisation smartphone / ordinateur (Supabase) | ✅ Livrée |
| 3 | Calcul mental, conversions, heure ; conjugaison, mots invariables, accords ; anglais | ✅ Livrée |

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


## Base de données (Supabase), à faire une fois

1. Supabase → **SQL Editor** → **New query** : coller le contenu de [`supabase/schema.sql`](supabase/schema.sql), puis **Run**.
2. Supabase → **Authentication → URL Configuration** : mettre `https://revisions-ce2.vercel.app` dans **Site URL**
   (c'est l'adresse vers laquelle renvoie le lien de confirmation reçu par e-mail).
3. Dans l'application : **Créer le compte** avec l'e-mail du parent, confirmer l'e-mail, puis se connecter
   sur chaque appareil.

Pour éviter que des inconnus créent des comptes sur votre projet, vous pouvez ensuite désactiver
les inscriptions : Authentication → Sign In / Providers → décocher *Allow new users to sign up*.

L'URL du projet et la clé *publishable* sont dans [`src/config.ts`](src/config.ts). Cette clé est faite pour
être publique : chaque compte ne peut lire et écrire que ses propres données (règles dans `schema.sql`).

### Éviter la mise en pause du projet gratuit

Supabase met en pause un projet gratuit sans activité pendant 7 jours. La tâche GitHub
[`keep-alive.yml`](.github/workflows/keep-alive.yml) appelle la fonction `ping()` de la base tous les 3 jours.
GitHub désactive les tâches planifiées d'un dépôt public sans aucune activité pendant 60 jours :
il envoie alors un e-mail, et il suffit de la réactiver dans l'onglet **Actions**.

### Comment fonctionne la synchronisation

- Les données sont d'abord enregistrées sur l'appareil : l'application marche hors ligne.
- Au démarrage, au retour sur l'application, au retour du réseau et 1,5 s après chaque changement,
  l'application lit la version en ligne, la fusionne avec celle de l'appareil, puis envoie le résultat.
- La fusion ne perd rien : les gains et retraits de la tirelire de tous les appareils sont gardés,
  chaque calcul garde son historique le plus récent, les réglages les plus récents gagnent.

## Contenu des matières (tout se règle dans l'espace parent)

| Matière | Exercices | Réglages |
| --- | --- | --- |
| Maths | Tables, calcul mental, conversions, lire l'heure | Tables 1 à 12 ; types de calcul et nombres jusqu'à 20 / 100 / 1 000 ; unités ; précision de l'heure et chrono propre |
| Français | Conjugaison, mots invariables (lus à voix haute), accords | Temps (présent, futur, imparfait, passé composé) et verbes ; listes de mots et de paires modifiables |
| Anglais | Vocabulaire : mot français → mot anglais | 8 thèmes, mots ajoutables ou retirables, majuscules tolérées ou non |

Chaque matière a son chrono (activable, durée réglable) et son compteur de 10 d'affilée ;
la tirelire et le plafond hebdomadaire sont communs. Calcul mental, conversions et heure sont
désactivés par défaut : le parent les active dans Réglages → Maths.

La conjugaison est calculée par `src/domain/conjugation.ts` (verbes en -er avec leurs cas
particuliers, 2e groupe, verbes en -dre, ~35 verbes irréguliers). Pour un verbe inconnu,
le parent saisit les formes une fois dans les réglages.

## Organisation du code

```
src/
  domain/      règles du jeu, sans interface (testées)
    maths.ts       génération des questions à partir des tables actives
    mastery.ts     niveaux de maîtrise et tirage adaptatif
    streak.ts      compteur de 10 d'affilée
    wallet.ts      tirelire et plafond hebdomadaire
    merge.ts       fusion des données entre appareils
    questions.ts   toutes les questions, quelle que soit la matière
    conjugation.ts base de conjugaison
    mathsExtra.ts  calcul mental, conversions, heure
    content.ts     listes de départ (mots, accords, vocabulaire anglais)
  storage/     stockage sur l'appareil (store.ts) et compte en ligne (remote.ts)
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
- Le parent peut remettre à zéro la tirelire et/ou la progression (Réglages → Remettre à zéro, confirmation par le code).
  La remise à zéro est datée : un appareil resté hors ligne ne peut pas ramener les anciennes données.
