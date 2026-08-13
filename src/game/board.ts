import {
  HOME_ENTRY,
  HOME_LANE,
  HOME_SLOT,
  MAX_PROGRESS,
  SAFE_INDICES,
  START_OFFSET,
  TRACK,
  TRACK_LENGTH,
  YARD_SLOTS,
} from "./constants";
import type { Cell, Pawn, PlayerColor } from "./types";

/**
 * Traduit un avancement relatif en index absolu sur le circuit partage.
 * Renvoie `null` si le pion a deja quitte le circuit pour son couloir final.
 */
export function trackIndexOf(color: PlayerColor, progress: number): number | null {
  if (progress < 0 || progress > HOME_ENTRY) return null;
  return (START_OFFSET[color] + progress) % TRACK_LENGTH;
}

/** Vrai si la case absolue protege ses occupants de toute capture. */
export function isSafeIndex(index: number): boolean {
  return SAFE_INDICES.has(index);
}

/**
 * Position d'un pion sur la grille 15x15.
 * C'est le seul pont entre le moteur et le rendu : le composant Pawn n'a
 * besoin de rien d'autre pour se placer.
 */
export function cellOf(pawn: Pawn): Cell {
  if (pawn.state === "yard") {
    return YARD_SLOTS[pawn.color][pawn.slot] ?? { row: 0, col: 0 };
  }

  if (pawn.state === "home" || pawn.progress >= MAX_PROGRESS) {
    // Une place distincte par pion : les quatre restent lisibles au centre.
    return HOME_SLOT[pawn.color][pawn.slot] ?? { row: 7, col: 7 };
  }

  const index = trackIndexOf(pawn.color, pawn.progress);
  if (index !== null) {
    return TRACK[index] ?? { row: 0, col: 0 };
  }

  const laneStep = pawn.progress - HOME_ENTRY - 1;
  return HOME_LANE[pawn.color][laneStep] ?? HOME_SLOT[pawn.color][pawn.slot] ?? { row: 7, col: 7 };
}

/**
 * Repere la nature d'une case de la grille pour le rendu du fond.
 * Les 225 cases se repartissent exactement entre ces cinq roles.
 */
export type CellRole =
  | { kind: "yard"; color: PlayerColor }
  | { kind: "center" }
  | { kind: "lane"; color: PlayerColor }
  | { kind: "track"; index: number; start: PlayerColor | null; safe: boolean }
  | { kind: "void" };

const TRACK_LOOKUP = new Map<string, number>(
  TRACK.map((cell, index) => [`${cell.row}:${cell.col}`, index]),
);

const LANE_LOOKUP = new Map<string, PlayerColor>(
  (Object.keys(HOME_LANE) as PlayerColor[]).flatMap((color) =>
    HOME_LANE[color].map((cell) => [`${cell.row}:${cell.col}`, color] as const),
  ),
);

const START_LOOKUP = new Map<number, PlayerColor>(
  (Object.keys(START_OFFSET) as PlayerColor[]).map((color) => [START_OFFSET[color], color]),
);

function yardColorAt(row: number, col: number): PlayerColor | null {
  if (row <= 5 && col <= 5) return "red";
  if (row <= 5 && col >= 9) return "green";
  if (row >= 9 && col >= 9) return "yellow";
  if (row >= 9 && col <= 5) return "blue";
  return null;
}

/** Determine le role d'une case a partir de ses coordonnees entieres. */
export function roleOf(row: number, col: number): CellRole {
  const yard = yardColorAt(row, col);
  if (yard) return { kind: "yard", color: yard };

  if (row >= 6 && row <= 8 && col >= 6 && col <= 8) return { kind: "center" };

  const lane = LANE_LOOKUP.get(`${row}:${col}`);
  if (lane) return { kind: "lane", color: lane };

  const index = TRACK_LOOKUP.get(`${row}:${col}`);
  if (index !== undefined) {
    return {
      kind: "track",
      index,
      start: START_LOOKUP.get(index) ?? null,
      safe: isSafeIndex(index),
    };
  }

  return { kind: "void" };
}
