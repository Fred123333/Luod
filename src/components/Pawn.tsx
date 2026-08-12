"use client";

import { BOARD_SIZE, COLOR_LABEL, STEP_DURATION_MS } from "@/game/constants";
import type { Pawn as PawnModel, PlayerColor } from "@/game/types";

/**
 * Classes ecrites en toutes lettres : Tailwind analyse le code source, une
 * classe construite dynamiquement (`bg-ludo-${color}`) ne serait pas generee.
 */
const BODY: Record<PlayerColor, string> = {
  red: "bg-ludo-red border-ludo-red-deep",
  green: "bg-ludo-green border-ludo-green-deep",
  yellow: "bg-ludo-yellow border-ludo-yellow-deep",
  blue: "bg-ludo-blue border-ludo-blue-deep",
};

const HALO: Record<PlayerColor, string> = {
  red: "bg-ludo-red",
  green: "bg-ludo-green",
  yellow: "bg-ludo-yellow",
  blue: "bg-ludo-blue",
};

const CELL_PERCENT = 100 / BOARD_SIZE;

interface PawnProps {
  pawn: PawnModel;
  row: number;
  col: number;
  selectable: boolean;
  onSelect: (pawnId: string) => void;
}

export function Pawn({ pawn, row, col, selectable, onSelect }: PawnProps) {
  const atHome = pawn.state === "home";
  const label = `${COLOR_LABEL[pawn.color]}, pion ${pawn.slot + 1}`;

  return (
    <button
      type="button"
      aria-label={selectable ? `Deplacer ${label}` : label}
      disabled={!selectable}
      onClick={() => onSelect(pawn.id)}
      className={[
        "ludo-pawn absolute grid place-items-center border-0 bg-transparent p-0",
        selectable
          ? "z-20 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
          : "z-10 cursor-default",
      ].join(" ")}
      style={{
        left: `${col * CELL_PERCENT}%`,
        top: `${row * CELL_PERCENT}%`,
        width: `${CELL_PERCENT}%`,
        height: `${CELL_PERCENT}%`,
        ["--ludo-step" as string]: `${STEP_DURATION_MS}ms`,
      }}
    >
      {selectable && (
        <span
          aria-hidden="true"
          className={`ludo-beacon absolute inset-[6%] rounded-full ${HALO[pawn.color]}`}
        />
      )}

      <span
        aria-hidden="true"
        className={[
          "relative block rounded-full border-2 shadow-sm transition-transform",
          BODY[pawn.color],
          atHome ? "h-[58%] w-[58%]" : "h-[76%] w-[76%]",
          selectable ? "scale-110 hover:scale-125" : "",
        ].join(" ")}
      >
        <span className="absolute left-[22%] top-[18%] h-[26%] w-[26%] rounded-full bg-white/55" />
      </span>
    </button>
  );
}
