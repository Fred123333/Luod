# Ludo

Jeu de Ludo aux règles classiques, jouable à 2, 3 ou 4. Application **Next.js 16
entièrement côté client** : aucune route serveur, aucune base de données, aucun
appel réseau à l'exécution.

Modes disponibles : joueurs humains sur le même écran (*hotseat*), adversaires
automatiques, ou n'importe quel mélange des deux.

---

## Installation

Prérequis : **Node.js 20.9 ou plus** (`node --version`).

```bash
npm install       # installe les dépendances
npm run dev       # démarre sur http://localhost:3000
```

## Commandes

| Commande | Effet |
| --- | --- |
| `npm run dev` | Serveur de développement, rechargement à chaud |
| `npm run build` | Compile la version de production |
| `npm start` | Sert la version compilée (nécessite `build` au préalable) |
| `npm run lint` | ESLint sur tout le projet |
| `npm run typecheck` | Vérification TypeScript sans émission |
| `npm test` | Lance les 24 tests |
| `npm run test:watch` | Tests en mode surveillance |

### Déploiement en site statique

Le jeu n'utilisant aucune fonctionnalité serveur, il peut être exporté en
fichiers statiques et hébergé n'importe où (Vercel, Netlify, S3, un simple
Nginx). Décommentez `output: "export"` dans `next.config.mjs`, puis :

```bash
npm run build     # produit le dossier out/
```

---

## Architecture

Le rendu est organisé en **trois couches superposées**, et cette séparation
gouverne toute la structure du code :

| Couche | Contenu | Fréquence de rendu |
| --- | --- | --- |
| 3 — Interface | Panneaux joueurs, dé, journal | À chaque changement de tour |
| 2 — Pions | 16 jetons positionnés en absolu | À chaque déplacement |
| 1 — Plateau | Un seul SVG `viewBox="0 0 15 15"` | **Jamais** — dessiné une fois |

La couche 1 est un **unique élément SVG**, et non 225 `<div>` bordés. Deux
raisons : une case vaut exactement une unité du repère SVG, donc les
coordonnées du moteur s'y écrivent telles quelles ; et les traits portent
`vector-effect="non-scaling-stroke"`, ce qui leur garantit **1 pixel exact à
l'écran quelle que soit la taille du plateau**. Une grille de div produit des
largeurs fractionnaires, donc des traits inégaux et flous.

### Le plateau tient toujours dans l'écran

La page est une **colonne flex de hauteur définie** (`h-dvh`). Tout ce qui
entoure le plateau est `shrink-0` ; seul le plateau porte `flex-1`, il occupe
donc exactement la hauteur restante. Sa racine combine `aspect-square h-full
max-h-full max-w-full` : le carré se dimensionne par la hauteur disponible et se
borne par la largeur, il ne peut donc déborder dans aucun sens.

Sur écran étroit, le journal des coups et le rappel des règles cèdent la place
au plateau ; ils réapparaissent à partir de `lg`.

Les pions ne sont **pas** des enfants de la grille CSS. S'ils l'étaient, ils
sauteraient d'une case à l'autre sans animation possible. Placés en position
absolue par-dessus, un simple changement de `left`/`top` produit un glissement
fluide, et permet aussi de décaler légèrement deux pions empilés sur une même
case.

### Le principe directeur : un réducteur pur

Tout l'état de la partie transite par une seule fonction, `gameReducer`, qui
n'accède ni au DOM, ni à `Math.random()`, ni à `localStorage`. **La valeur du dé
lui est passée en paramètre** au lieu d'être tirée à l'intérieur.

Conséquences concrètes :

- le moteur est testable sans navigateur (voir `src/game/__tests__/`) ;
- une partie est rejouable à l'identique à partir d'une graine ;
- le jour où un mode multijoueur en ligne est ajouté, **le fichier
  `reducer.ts` tourne tel quel côté serveur**, sans une ligne à réécrire.

Le hook `useLudoGame` fournit au réducteur ce qu'un moteur de jeu ne doit pas
contenir : l'aléatoire, le temps et la persistance.

---

## Rôle de chaque fichier

### Racine

| Fichier | Rôle |
| --- | --- |
| `package.json` | Dépendances et scripts |
| `next.config.mjs` | Configuration Next.js ; contient le commutateur d'export statique |
| `postcss.config.mjs` | Branche Tailwind v4 sur PostCSS |
| `tsconfig.json` | TypeScript en mode strict, avec `noUncheckedIndexedAccess` et l'alias `@/*` |
| `eslint.config.mjs` | Configuration plate ESLint 9 |
| `vitest.config.mts` | Configuration des tests |

### `src/game/` — le moteur, sans React

C'est le cœur du projet. Aucun fichier de ce dossier n'importe React.

| Fichier | Rôle |
| --- | --- |
| `types.ts` | Tous les types du domaine : `Pawn`, `Player`, `GameState`, `GameAction`. À lire en premier pour comprendre le reste. |
| `constants.ts` | **La table des 52 cases du circuit**, les couloirs finaux, les garages, les cases sécurisées. Source de vérité unique de la géométrie. |
| `board.ts` | Convertit un avancement de pion en coordonnées de grille. Seul pont entre le moteur et le rendu. |
| `rules.ts` | Calcul des coups légaux, résolution des captures, conditions de victoire. |
| `reducer.ts` | **La machine à états.** Fonction pure recevant l'état et une action, renvoyant le nouvel état. |
| `bot.ts` | Barème de l'adversaire automatique : capturer, rentrer, sortir du garage, se mettre à l'abri. |

### `src/hooks/`

| Fichier | Rôle |
| --- | --- |
| `useLudoGame.ts` | Orchestre la partie : file d'animation, lancers automatiques des bots, sauvegarde dans `localStorage`. Expose `roll`, `selectPawn`, `startGame`, `reset`. |
| `useIsClient.ts` | Diffère le montage du jeu jusqu'après l'hydratation, via `useSyncExternalStore`. Évite tout écart entre le HTML du serveur et celui du navigateur. |

### `src/components/`

| Fichier | Rôle |
| --- | --- |
| `Board.tsx` | Couches 1 et 2 : la surface SVG du plateau, et les 16 pions par-dessus. Contient aussi le bornage de l'éventail des pions empilés. |
| `Pawn.tsx` | Un jeton. Positionné en absolu, animé, cliquable quand il est jouable. |
| `Dice.tsx` | Le dé et son animation de lancer. |
| `PlayerPanel.tsx` | Couche 3 : identité d'un joueur, progression, et son dé quand c'est son tour. |
| `SetupScreen.tsx` | Choix des couleurs et de leur pilote (joueur ou automatique). |
| `GameScreen.tsx` | Assemble plateau, panneaux, statut et journal. |

### `src/app/`

| Fichier | Rôle |
| --- | --- |
| `layout.tsx` | Coquille HTML, métadonnées, polices. |
| `page.tsx` | Point d'entrée : bascule entre écran de configuration et écran de jeu. |
| `tailwind.css` | **Unique feuille de style du projet.** Contient l'import Tailwind, tous les jetons de design dans un bloc `@theme`, et les animations. |

> Il n'y a **pas** de `globals.css`. Couleurs, polices et rayons sont déclarés
> dans le bloc `@theme` de `tailwind.css` ; Tailwind v4 en dérive
> automatiquement les classes utilitaires (`bg-ludo-red`, `text-ink-dim`,
> `font-display`…). Pour changer la charte du projet, ce fichier suffit.

### Tests

| Fichier | Couverture |
| --- | --- |
| `src/game/__tests__/engine.test.ts` | Géométrie du plateau, coups légaux, captures, enchaînement des tours, pureté du réducteur |
| `src/game/__tests__/simulation.test.ts` | 300 parties complètes jouées de bout en bout, pour détecter tout blocage |
| `src/components/__tests__/render.test.tsx` | Montage réel des composants, contraintes de taille du plateau, non-débordement des pions empilés, accessibilité, fin de partie |

---

## Règles implémentées

- Il faut un **6** pour sortir un pion du garage.
- Un **6 donne un tour bonus**. **Trois 6 consécutifs annulent le tour.**
- **Capturer** un adversaire le renvoie au garage et donne un tour bonus.
- **Amener un pion au centre** donne également un tour bonus.
- **Huit cases sécurisées** (les 4 départs et les 4 cases étoilées) protègent de
  toute capture ; plusieurs pions peuvent y cohabiter.
- Il faut le **compte exact** pour atteindre le centre ; un dé trop élevé rend le
  coup illégal.
- La partie s'arrête quand il ne reste qu'un joueur n'ayant pas terminé. Un
  classement est établi dans l'ordre d'arrivée.

### Choix explicites

**Pas de règle de barrage.** Deux pions de la même couleur sur une case
n'empêchent pas un adversaire de passer. C'est la variante la plus courante et
de loin la plus simple à valider ; l'ajouter reviendrait à modifier
`legalMoves()` dans `rules.ts`, sans toucher au reste.

**Un coup unique se joue tout seul.** Quand un seul pion est jouable, l'interface
le déplace après un court délai plutôt que d'exiger un clic sans choix réel.

---

## Décisions techniques à connaître

**Polices système.** Le projet n'utilise pas `next/font/google`. Un build qui
télécharge des polices chez Google échoue en intégration continue sans accès
réseau, et l'hébergement de Google Fonts a déjà donné lieu à des condamnations
RGPD en Europe. Pour passer à une police auto-hébergée, déposez les fichiers dans
`src/app/fonts/`, déclarez-les avec `next/font/local` dans `layout.tsx`, et
pointez `--font-display` / `--font-sans` vers les variables produites.

**Commentaires sans accents.** Les commentaires du code source sont en ASCII pur,
pour éliminer tout risque d'encodage lors des transferts entre environnements.
La documentation et l'interface, elles, sont en français accentué.

**Persistance locale.** La partie en cours est sauvegardée dans `localStorage`
sous la clé `ludo:save:v1`. Une sauvegarde interrompue en pleine animation
reprend au repos. Si le stockage est indisponible (navigation privée), le jeu
reste jouable, simplement sans reprise.

**Accessibilité.** Chaque pion est un `<button>` doté d'un libellé explicite, le
statut de la partie est annoncé via `aria-live`, le focus clavier est visible, et
toutes les animations sont désactivées si le système demande une réduction des
mouvements.

---

## Limites du périmètre frontend

Ce projet ne contient **aucun code serveur**, par conception. Cela exclut :

- le **multijoueur en ligne** — il exige un serveur WebSocket détenant l'état
  autoritaire ;
- les **comptes, profils et classements persistants** ;
- l'**anti-triche** — le dé étant tiré dans le navigateur, un joueur peut forcer
  sa valeur via les outils de développement. Sans conséquence en *hotseat* ou
  contre des bots, rédhibitoire en ligne.

Le chemin vers le multijoueur est déjà préparé : `src/game/` ne dépend de rien
d'autre que de lui-même. Il se déplace côté serveur sans modification, le client
n'ayant plus qu'à émettre des actions et recevoir l'état en retour.

---

## Propriété intellectuelle

Le Ludo dérive du Pachisi indien et appartient au domaine public ; ses règles ne
sont pas protégeables. Les couleurs, la typographie et l'ensemble des éléments
graphiques de ce projet sont originaux. Aucun visuel, logo ou nom appartenant à
une application commerciale existante n'est utilisé.
