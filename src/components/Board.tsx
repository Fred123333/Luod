"use client";

import { useMemo } from "react";

import { cellOf } from "@/game/board";
import {
  BOARD_SIZE,
  COLOR_LABEL,
  HOME_LANE,
  PLAYER_ORDER,
  SAFE_INDICES,
  START_OFFSET,
  TRACK,
  YARD_ORIGIN,
} from "@/game/constants";
import type { Cell, Pawn as PawnModel, PlayerColor } from "@/game/types";

import { Pawn } from "./Pawn";

const CELL_PERCENT = 100 / BOARD_SIZE;
/** Ecartement applique quand plusieurs pions partagent une case. */
const STACK_SPREAD = 0.17;

const FILL: Record<PlayerColor, string> = {
  red: "fill-ludo-red",
  green: "fill-ludo-green",
  yellow: "fill-ludo-yellow",
  blue: "fill-ludo-blue",
};

const STROKE: Record<PlayerColor, string> = {
  red: "stroke-ludo-red-deep",
  green: "stroke-ludo-green-deep",
  yellow: "stroke-ludo-yellow-deep",
  blue: "stroke-ludo-blue-deep",
};

/** Coin haut-gauche du panneau interieur de chaque garage, en unites de case. */
const YARD_PANEL: Record<PlayerColor, Cell> = {
  red: { row: 1, col: 1 },
  green: { row: 1, col: 10 },
  yellow: { row: 10, col: 10 },
  blue: { row: 10, col: 1 },
};

/** Index de depart -> couleur, pour colorer les quatre cases d'entree. */
const START_BY_INDEX = new Map<number, PlayerColor>(
  PLAYER_ORDER.map((color) => [START_OFFSET[color], color]),
);

/**
 * Translation a appliquer a un eventail de pions pour qu'il tienne entier
 * dans la grille. Sur une case de bord, on decale l'ensemble vers l'interieur
 * plutot que de rabattre chaque pion : l'ecartement entre eux est preserve,
 * donc on continue de voir combien il y en a.
 */
function fitInside(base: number, half: number): number {
  if (base - half < 0) return half - base;
  if (base + half > BOARD_SIZE - 1) return BOARD_SIZE - 1 - half - base;
  return 0;
}

/** Etoile centree sur une case, dessinee dans le repere du plateau. */
function starPath(row: number, col: number): string {
  const cx = col + 0.5;
  const cy = row + 0.5;
  const outer = 0.34;
  const inner = 0.15;

  return Array.from({ length: 10 }, (_, step) => {
    const radius = step % 2 === 0 ? outer : inner;
    const angle = (Math.PI / 5) * step - Math.PI / 2;
    return `${(cx + radius * Math.cos(angle)).toFixed(3)},${(cy + radius * Math.sin(angle)).toFixed(3)}`;
  }).join(" ");
}

/**
 * Couche 1 du rendu : le plateau statique, en un seul SVG.
 *
 * Le repere du SVG est la grille elle-meme (`viewBox="0 0 15 15"`), donc une
 * case vaut exactement une unite et les coordonnees du moteur s'y ecrivent
 * telles quelles. Les traits portent `vector-effect="non-scaling-stroke"` :
 * ils mesurent 1 pixel a l'ecran quelle que soit la taille du plateau, ce
 * qu'une grille de 225 div bordees ne peut pas garantir.
 */
function BoardSurface() {
  return (
    <svg
      viewBox={`0 0 ${BOARD_SIZE} ${BOARD_SIZE}`}
      className="absolute inset-0 h-full w-full"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="ludo-sheen" x1="0" y1="0" x2="0.35" y2="1">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.5" />
          <stop offset="55%" stopColor="#ffffff" stopOpacity="0" />
          <stop offset="100%" stopColor="#6b5f45" stopOpacity="0.16" />
        </linearGradient>
      </defs>

      <rect width={BOARD_SIZE} height={BOARD_SIZE} className="fill-paper" />

      {PLAYER_ORDER.map((color) => {
        const yard = YARD_ORIGIN[color];
        const panel = YARD_PANEL[color];
        return (
          <g key={`yard-${color}`}>
            <rect x={yard.col} y={yard.row} width={6} height={6} className={FILL[color]} />
            <rect
              x={panel.col}
              y={panel.row}
              width={4}
              height={4}
              rx={0.3}
              className={`fill-paper ${STROKE[color]}`}
              strokeWidth={2}
              vectorEffect="non-scaling-stroke"
            />
          </g>
        );
      })}

      {TRACK.map((cell, index) => {
        const start = START_BY_INDEX.get(index);
        return (
          <rect
            key={`track-${index}`}
            x={cell.col}
            y={cell.row}
            width={1}
            height={1}
            className={start ? `${FILL[start]} stroke-black/20` : "fill-paper stroke-paper-line"}
            strokeWidth={1}
            vectorEffect="non-scaling-stroke"
          />
        );
      })}

      {PLAYER_ORDER.flatMap((color) =>
        HOME_LANE[color].map((cell, step) => (
          <rect
            key={`lane-${color}-${step}`}
            x={cell.col}
            y={cell.row}
            width={1}
            height={1}
            className={`${FILL[color]} stroke-black/20`}
            strokeWidth={1}
            vectorEffect="non-scaling-stroke"
          />
        )),
      )}

      {[...SAFE_INDICES]
        .filter((index) => !START_BY_INDEX.has(index))
        .map((index) => {
          const cell = TRACK[index];
          if (!cell) return null;
          return (
            <polygon
              key={`safe-${index}`}
              points={starPath(cell.row, cell.col)}
              className="fill-paper-line"
            />
          );
        })}

      <polygon points="6,6 6,9 7.5,7.5" className={FILL.red} />
      <polygon points="6,6 9,6 7.5,7.5" className={FILL.green} />
      <polygon points="9,6 9,9 7.5,7.5" className={FILL.yellow} />
      <polygon points="6,9 9,9 7.5,7.5" className={FILL.blue} />
      <rect
        x={6}
        y={6}
        width={3}
        height={3}
        fill="none"
        className="stroke-black/25"
        strokeWidth={1}
        vectorEffect="non-scaling-stroke"
      />

    </svg>
  );
}

interface BoardProps {
  pawns: Record<string, PawnModel>;
  legalMoves: readonly string[];
  selectable: boolean;
  onSelect: (pawnId: string) => void;
}

/**
 * Plateau complet : la surface statique, puis les pions par-dessus.
 *
 * La racine se dimensionne par sa hauteur (`h-full` + `aspect-square`) et se
 * borne par sa largeur (`max-w-full`) : le carre se loge donc toujours
 * entierement dans la place que son parent lui laisse, sans jamais deborder
 * ni dans un sens ni dans l'autre.
 */
export function Board({ pawns, legalMoves, selectable, onSelect }: BoardProps) {
  const placed = useMemo(() => {
    const list = Object.values(pawns);
    const cells = new Map<string, Cell>();
    const groups = new Map<string, string[]>();

    for (const pawn of list) {
      const cell = cellOf(pawn);
      cells.set(pawn.id, cell);
      if (pawn.state !== "active") continue;
      const key = `${cell.row}:${cell.col}`;
      groups.set(key, [...(groups.get(key) ?? []), pawn.id]);
    }

    return list.map((pawn) => {
      const cell = cells.get(pawn.id) ?? { row: 0, col: 0 };
      const group = groups.get(`${cell.row}:${cell.col}`) ?? [];
      const rank = group.indexOf(pawn.id);
      const stacked = group.length > 1 && rank >= 0;

      // Plusieurs pions sur une meme case s'eventaillent en diagonale.
      const half = stacked ? ((group.length - 1) / 2) * STACK_SPREAD : 0;
      const shift = stacked ? rank * STACK_SPREAD - half : 0;

      return {
        pawn,
        row: cell.row + shift + fitInside(cell.row, half),
        col: cell.col + shift + fitInside(cell.col, half),
      };
    });
  }, [pawns]);

  return (
    <div
      className="relative aspect-square h-full max-h-full w-auto max-w-full overflow-hidden rounded-board bg-paper shadow-[0_2px_0_rgba(255,255,255,0.06),0_28px_60px_-20px_rgba(0,0,0,0.95),0_0_0_1px_rgba(0,0,0,0.5)] ring-1 ring-white/10"
      role="group"
      aria-label="Plateau de jeu"
    >
      <BoardSurface />

      {/* Voile lumineux : donne au carton son relief, sans gener les clics. */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[linear-gradient(150deg,rgba(255,255,255,0.42)_0%,rgba(255,255,255,0)_42%,rgba(80,68,44,0.16)_100%)]"
      />

      {placed.map(({ pawn, row, col }) => (
        <Pawn
          key={pawn.id}
          pawn={pawn}
          row={row}
          col={col}
          selectable={selectable && legalMoves.includes(pawn.id)}
          onSelect={onSelect}
        />
      ))}

      <span className="sr-only">
        Plateau de Ludo, grille de {BOARD_SIZE} cases sur {BOARD_SIZE}, garages{" "}
        {PLAYER_ORDER.map((color) => COLOR_LABEL[color].toLowerCase()).join(", ")}.
      </span>
    </div>
  );
}

export { CELL_PERCENT };
