/**
 * Types du domaine metier.
 *
 * Aucun type de ce fichier ne depend de React ni du DOM : le moteur de jeu
 * est volontairement isolable, testable et reutilisable cote serveur.
 */

/** Les quatre couleurs du plateau, dans le sens horaire depuis le coin haut-gauche. */
export type PlayerColor = "red" | "green" | "yellow" | "blue";

/** Qui controle une couleur. */
export type PlayerKind = "human" | "bot";

/**
 * Etat d'un pion.
 * - `yard`   : au garage, il faut un 6 pour en sortir
 * - `active` : sur le circuit ou dans le couloir final
 * - `home`   : arrive au centre, immobilise jusqu'a la fin de la partie
 */
export type PawnState = "yard" | "active" | "home";

export interface Pawn {
  /** Identifiant stable, de la forme `red-0`. */
  id: string;
  color: PlayerColor;
  /** Emplacement 0..3 dans le garage, utilise pour le rendu au repos. */
  slot: number;
  state: PawnState;
  /**
   * Avancement relatif au depart de SA couleur, de 0 a MAX_PROGRESS.
   * 0..50  -> circuit principal
   * 51..55 -> couloir final
   * 56     -> centre
   * Valeur non signifiante quand `state === "yard"`.
   */
  progress: number;
}

export interface Player {
  color: PlayerColor;
  kind: PlayerKind;
  name: string;
}

/**
 * Phase du tour courant. Le rendu s'en sert pour savoir quoi activer.
 * - `setup`     : ecran de configuration, aucune partie en cours
 * - `rolling`   : on attend un lancer de de
 * - `choosing`  : le de est lance, on attend le choix d'un pion
 * - `animating` : un pion avance case par case, le plateau est verrouille
 * - `finished`  : la partie est terminee
 */
export type Phase = "setup" | "rolling" | "choosing" | "animating" | "finished";

/** Deplacement en cours de lecture, consomme une case a la fois. */
export interface PendingMove {
  pawnId: string;
  remaining: number;
}

/** Dernier fait notable, utilise pour les messages et les effets visuels. */
export type GameEvent =
  | { type: "roll"; color: PlayerColor; value: number }
  | { type: "release"; color: PlayerColor }
  | { type: "capture"; color: PlayerColor; victims: PlayerColor[] }
  | { type: "home"; color: PlayerColor }
  | { type: "noMove"; color: PlayerColor }
  | { type: "burned"; color: PlayerColor }
  | { type: "finish"; color: PlayerColor }
  | { type: "gameOver" };

export interface GameState {
  phase: Phase;
  players: Player[];
  /** Index dans `players` du joueur dont c'est le tour. */
  turnIndex: number;
  /** Tous les pions de la partie, indexes par identifiant. */
  pawns: Record<string, Pawn>;
  /** Valeur du de affichee, `null` tant que rien n'a ete lance. */
  die: number | null;
  /** Compteur de 6 consecutifs : a 3, le tour est brule. */
  consecutiveSixes: number;
  /** Identifiants des pions jouables avec le de courant. */
  legalMoves: string[];
  pending: PendingMove | null;
  lastEvent: GameEvent | null;
  /** Couleurs ayant rentre leurs 4 pions, dans l'ordre d'arrivee. */
  ranking: PlayerColor[];
  /** Journal lisible des derniers coups, le plus recent en premier. */
  log: string[];
}

/**
 * Actions du reducteur.
 *
 * `roll` recoit la valeur du de en parametre au lieu de la tirer lui-meme :
 * c'est ce qui garde le reducteur pur, donc testable et rejouable a
 * l'identique cote serveur si un mode en ligne est ajoute plus tard.
 */
export type GameAction =
  | { type: "start"; players: Player[] }
  | { type: "roll"; value: number }
  | { type: "choose"; pawnId: string }
  | { type: "step" }
  | { type: "reset" }
  | { type: "hydrate"; state: GameState };

/** Coordonnees sur la grille 15x15. Les valeurs fractionnaires servent aux garages. */
export interface Cell {
  row: number;
  col: number;
}
