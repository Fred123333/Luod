import type { Cell, PlayerColor } from "./types";

/** Le plateau est une grille carree de 15 cases de cote. */
export const BOARD_SIZE = 15;

/** Nombre de cases du circuit principal. */
export const TRACK_LENGTH = 52;

/**
 * Avancement a partir duquel un pion quitte le circuit pour son couloir final.
 * Un pion a `progress === HOME_ENTRY` occupe la derniere case commune ;
 * le pas suivant l'engage dans le couloir.
 */
export const HOME_ENTRY = 50;

/** Longueur du couloir final, hors case centrale. */
export const HOME_LANE_LENGTH = 5;

/** Avancement d'un pion arrive au centre. Il faut le compte exact pour l'atteindre. */
export const MAX_PROGRESS = HOME_ENTRY + HOME_LANE_LENGTH + 1; // 56

/** Nombre de pions par joueur. */
export const PAWNS_PER_PLAYER = 4;

/** Ordre de jeu, sens horaire. */
export const PLAYER_ORDER: readonly PlayerColor[] = ["red", "green", "yellow", "blue"];

/**
 * Les 52 cases du circuit, dans le sens horaire.
 *
 * L'index 0 est la case de depart du rouge. Chaque couleur demarre 13 cases
 * plus loin que la precedente, ce qui donne les decalages de START_OFFSET.
 * Cette table est l'unique source de verite pour convertir un avancement en
 * position a l'ecran : ne la modifiez pas sans regenerer les tests.
 */
export const TRACK: readonly Cell[] = [
  { row: 6, col: 1 }, { row: 6, col: 2 }, { row: 6, col: 3 }, { row: 6, col: 4 }, { row: 6, col: 5 },
  { row: 5, col: 6 }, { row: 4, col: 6 }, { row: 3, col: 6 }, { row: 2, col: 6 }, { row: 1, col: 6 },
  { row: 0, col: 6 },
  { row: 0, col: 7 },
  { row: 0, col: 8 }, { row: 1, col: 8 }, { row: 2, col: 8 }, { row: 3, col: 8 }, { row: 4, col: 8 },
  { row: 5, col: 8 },
  { row: 6, col: 9 }, { row: 6, col: 10 }, { row: 6, col: 11 }, { row: 6, col: 12 }, { row: 6, col: 13 },
  { row: 6, col: 14 },
  { row: 7, col: 14 },
  { row: 8, col: 14 }, { row: 8, col: 13 }, { row: 8, col: 12 }, { row: 8, col: 11 }, { row: 8, col: 10 },
  { row: 8, col: 9 },
  { row: 9, col: 8 }, { row: 10, col: 8 }, { row: 11, col: 8 }, { row: 12, col: 8 }, { row: 13, col: 8 },
  { row: 14, col: 8 },
  { row: 14, col: 7 },
  { row: 14, col: 6 }, { row: 13, col: 6 }, { row: 12, col: 6 }, { row: 11, col: 6 }, { row: 10, col: 6 },
  { row: 9, col: 6 },
  { row: 8, col: 5 }, { row: 8, col: 4 }, { row: 8, col: 3 }, { row: 8, col: 2 }, { row: 8, col: 1 },
  { row: 8, col: 0 },
  { row: 7, col: 0 },
  { row: 6, col: 0 },
];

/** Index dans TRACK de la case de depart de chaque couleur. */
export const START_OFFSET: Record<PlayerColor, number> = {
  red: 0,
  green: 13,
  yellow: 26,
  blue: 39,
};

/**
 * Cases sur lesquelles un pion ne peut jamais etre capture :
 * les 4 departs, plus les 4 cases etoilees situees 8 cases plus loin.
 */
export const SAFE_INDICES: ReadonlySet<number> = new Set([0, 8, 13, 21, 26, 34, 39, 47]);

/** Couloir final de chaque couleur, de l'entree vers le centre. */
export const HOME_LANE: Record<PlayerColor, readonly Cell[]> = {
  red: [
    { row: 7, col: 1 }, { row: 7, col: 2 }, { row: 7, col: 3 }, { row: 7, col: 4 }, { row: 7, col: 5 },
  ],
  green: [
    { row: 1, col: 7 }, { row: 2, col: 7 }, { row: 3, col: 7 }, { row: 4, col: 7 }, { row: 5, col: 7 },
  ],
  yellow: [
    { row: 7, col: 13 }, { row: 7, col: 12 }, { row: 7, col: 11 }, { row: 7, col: 10 }, { row: 7, col: 9 },
  ],
  blue: [
    { row: 13, col: 7 }, { row: 12, col: 7 }, { row: 11, col: 7 }, { row: 10, col: 7 }, { row: 9, col: 7 },
  ],
};

/** Emplacements de repos des 4 pions dans chaque garage (coordonnees fractionnaires). */
export const YARD_SLOTS: Record<PlayerColor, readonly Cell[]> = {
  red: [
    { row: 1.5, col: 1.5 }, { row: 1.5, col: 3.5 }, { row: 3.5, col: 1.5 }, { row: 3.5, col: 3.5 },
  ],
  green: [
    { row: 1.5, col: 10.5 }, { row: 1.5, col: 12.5 }, { row: 3.5, col: 10.5 }, { row: 3.5, col: 12.5 },
  ],
  yellow: [
    { row: 10.5, col: 10.5 }, { row: 10.5, col: 12.5 }, { row: 12.5, col: 10.5 }, { row: 12.5, col: 12.5 },
  ],
  blue: [
    { row: 10.5, col: 1.5 }, { row: 10.5, col: 3.5 }, { row: 12.5, col: 1.5 }, { row: 12.5, col: 3.5 },
  ],
};

/** Coin haut-gauche du garage de chaque couleur, pour dessiner le fond. */
export const YARD_ORIGIN: Record<PlayerColor, Cell> = {
  red: { row: 0, col: 0 },
  green: { row: 0, col: 9 },
  yellow: { row: 9, col: 9 },
  blue: { row: 9, col: 0 },
};

/**
 * Les quatre places de stationnement d'une couleur, a l'interieur de son
 * triangle du centre. Une place par pion : arrives au bout du circuit, les
 * quatre restent dans le triangle sans jamais se recouvrir.
 */
export const HOME_SLOT: Record<PlayerColor, readonly Cell[]> = {
  red: [
    { row: 6.81, col: 5.83 }, { row: 6.81, col: 6.21 },
    { row: 7.19, col: 5.83 }, { row: 7.19, col: 6.21 },
  ],
  green: [
    { row: 5.83, col: 6.81 }, { row: 5.83, col: 7.19 },
    { row: 6.21, col: 6.81 }, { row: 6.21, col: 7.19 },
  ],
  yellow: [
    { row: 6.81, col: 7.79 }, { row: 6.81, col: 8.17 },
    { row: 7.19, col: 7.79 }, { row: 7.19, col: 8.17 },
  ],
  blue: [
    { row: 7.79, col: 6.81 }, { row: 7.79, col: 7.19 },
    { row: 8.17, col: 6.81 }, { row: 8.17, col: 7.19 },
  ],
};

/** Libelles francais des couleurs, utilises dans l'interface et le journal. */
export const COLOR_LABEL: Record<PlayerColor, string> = {
  red: "Rouge",
  green: "Vert",
  yellow: "Jaune",
  blue: "Bleu",
};

/**
 * Duree d'un saut de case, en millisecondes.
 *
 * Elle cadence le moteur ET alimente la variable CSS `--ludo-step`, qui pilote
 * le glissement et le bond du pion. Un seul nombre a changer pour regler la
 * vitesse : les deux restent forcement synchronises.
 */
export const STEP_DURATION_MS = 260;

/**
 * Duree du bond lui-meme, volontairement PLUS COURTE que l'intervalle.
 *
 * C'est ce qui distingue un saut d'un glissement : le pion franchit sa case en
 * 62 % du temps disponible, puis se pose et attend. Les 38 % restants sont un
 * temps d'arret visible. Si le bond durait tout l'intervalle, le mouvement
 * serait continu — et le pion ramperait.
 */
export const HOP_DURATION_MS = Math.round(STEP_DURATION_MS * 0.62);
