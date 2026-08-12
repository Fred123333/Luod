import { isSafeIndex, trackIndexOf } from "./board";
import { MAX_PROGRESS, PAWNS_PER_PLAYER, PLAYER_ORDER } from "./constants";
import type { Pawn, PlayerColor } from "./types";

export type PawnMap = Record<string, Pawn>;

/** Cree les 16 pions d'une partie neuve, tous au garage. */
export function createPawns(colors: readonly PlayerColor[]): PawnMap {
  const pawns: PawnMap = {};
  for (const color of colors) {
    for (let slot = 0; slot < PAWNS_PER_PLAYER; slot += 1) {
      const id = `${color}-${slot}`;
      pawns[id] = { id, color, slot, state: "yard", progress: 0 };
    }
  }
  return pawns;
}

/** Tous les pions d'une couleur, tries par emplacement de garage. */
export function pawnsOf(pawns: PawnMap, color: PlayerColor): Pawn[] {
  return Object.values(pawns)
    .filter((pawn) => pawn.color === color)
    .sort((a, b) => a.slot - b.slot);
}

/**
 * Identifiants des pions jouables avec cette valeur de de.
 *
 * Trois regles suffisent :
 * - un pion au garage ne sort que sur un 6 ;
 * - un pion arrive ne bouge plus ;
 * - un pion en course doit tomber pile sur le centre, jamais au-dela.
 */
export function legalMoves(pawns: PawnMap, color: PlayerColor, die: number): string[] {
  return pawnsOf(pawns, color)
    .filter((pawn) => {
      if (pawn.state === "home") return false;
      if (pawn.state === "yard") return die === 6;
      return pawn.progress + die <= MAX_PROGRESS;
    })
    .map((pawn) => pawn.id);
}

/**
 * Pions adverses captures si `pawn` s'immobilise sur sa case courante.
 *
 * La capture n'a lieu que sur le circuit partage et hors case securisee ;
 * un pion dans son couloir final est donc definitivement hors d'atteinte.
 */
export function capturesAt(pawns: PawnMap, pawn: Pawn): Pawn[] {
  if (pawn.state !== "active") return [];

  const index = trackIndexOf(pawn.color, pawn.progress);
  if (index === null || isSafeIndex(index)) return [];

  return Object.values(pawns).filter((other) => {
    if (other.color === pawn.color || other.state !== "active") return false;
    return trackIndexOf(other.color, other.progress) === index;
  });
}

/** Renvoie une copie des pions ou les cibles sont renvoyees au garage. */
export function sendHome(pawns: PawnMap, victims: readonly Pawn[]): PawnMap {
  if (victims.length === 0) return pawns;

  const next: PawnMap = { ...pawns };
  for (const victim of victims) {
    next[victim.id] = { ...victim, state: "yard", progress: 0 };
  }
  return next;
}

/** Vrai si les 4 pions de la couleur sont arrives au centre. */
export function hasFinished(pawns: PawnMap, color: PlayerColor): boolean {
  return pawnsOf(pawns, color).every((pawn) => pawn.state === "home");
}

/** Nombre de pions deja rentres, pour l'affichage des panneaux joueurs. */
export function homeCount(pawns: PawnMap, color: PlayerColor): number {
  return pawnsOf(pawns, color).filter((pawn) => pawn.state === "home").length;
}

/** Ordre de jeu restreint aux couleurs presentes, sens horaire preserve. */
export function orderedColors(colors: readonly PlayerColor[]): PlayerColor[] {
  return PLAYER_ORDER.filter((color) => colors.includes(color));
}
