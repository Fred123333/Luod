"use client";

import { BOARD_SIZE, COLOR_LABEL, HOP_DURATION_MS } from "@/game/constants";
import type { Pawn as PawnModel, PlayerColor } from "@/game/types";

/**
 * Classes ecrites en toutes lettres : Tailwind analyse le code source, une
 * classe construite dynamiquement (`bg-ludo-${color}`) ne serait pas generee.
 * Le degrade radial donne au jeton son volume : lumiere en haut a gauche,
 * assombrissement vers le bord oppose.
 */
const TOKEN: Record<PlayerColor, string> = {
  red: "bg-[radial-gradient(circle_at_32%_26%,#ec8a84_0%,#d4423d_54%,#8a2521_100%)]",
  green: "bg-[radial-gradient(circle_at_32%_26%,#7cc46b_0%,#47933a_54%,#265a1e_100%)]",
  yellow: "bg-[radial-gradient(circle_at_32%_26%,#f5c661_0%,#dd9c1e_54%,#8a5f08_100%)]",
  blue: "bg-[radial-gradient(circle_at_32%_26%,#6fa9e4_0%,#3579c4_54%,#1b4877_100%)]",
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

  /*
   * Cle de relance de l'animation.
   *
   * Un keyframe CSS ne rejoue pas si l'element reste monte. En changeant la
   * cle a chaque case franchie, React remonte le jeton et le bond repart :
   * c'est ce qui produit un saut par case au lieu d'un glissement continu.
   * `state` fait partie de la cle pour que la sortie du garage bondisse aussi,
   * alors qu'elle laisse `progress` a zero.
   */
  const hopKey = `${pawn.state}-${pawn.progress}`;

  return (
    <button
      type="button"
      aria-label={selectable ? `Deplacer ${label}` : label}
      disabled={!selectable}
      onClick={() => onSelect(pawn.id)}
      className={[
        "ludo-pawn absolute border-0 bg-transparent p-0",
        selectable
          ? "z-20 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
          : "z-10 cursor-default",
        atHome ? "z-[15]" : "",
      ].join(" ")}
      style={{
        left: `${col * CELL_PERCENT}%`,
        top: `${row * CELL_PERCENT}%`,
        width: `${CELL_PERCENT}%`,
        height: `${CELL_PERCENT}%`,
        ["--ludo-leap" as string]: `${HOP_DURATION_MS}ms`,
      }}
    >
      {selectable && (
        <span
          aria-hidden="true"
          className={`ludo-beacon absolute inset-[4%] rounded-full ${HALO[pawn.color]}`}
        />
      )}

      {/* Ombre portee : elle ne saute pas, elle se retracte quand le jeton monte. */}
      {!atHome && (
        <span
          key={`shadow-${hopKey}`}
          aria-hidden="true"
          className="ludo-hop-shadow absolute bottom-[7%] left-[26%] h-[12%] w-[48%] rounded-[50%] bg-black/50"
        />
      )}

      <span
        key={hopKey}
        aria-hidden="true"
        className={[
          "grid h-full w-full place-items-center",
          atHome ? "ludo-land" : "ludo-hop",
        ].join(" ")}
      >
        <span
          className={[
            "relative block rounded-full transition-transform",
            TOKEN[pawn.color],
            atHome
              // Un pion arrive se pose sur un triangle de SA couleur : sans ce
              // liseré clair, il s'y fondrait et paraitrait avoir disparu.
              ? "h-[38%] w-[38%] ring-2 ring-paper shadow-[0_0_0_1px_rgba(0,0,0,0.6),0_1px_3px_rgba(0,0,0,0.5)]"
              : "h-[74%] w-[74%] ring-1 ring-black/35 shadow-[0_2px_4px_-1px_rgba(0,0,0,0.55),inset_0_-2px_3px_rgba(0,0,0,0.28)]",
            selectable ? "scale-110 hover:scale-125" : "",
          ].join(" ")}
        >
          {/* Anneau interieur : rappelle la gorge d'un vrai jeton. */}
          {!atHome && (
            <span className="absolute inset-[22%] rounded-full ring-1 ring-white/25" />
          )}
          <span className="absolute left-[19%] top-[15%] h-[26%] w-[26%] rounded-full bg-white/75" />
        </span>
      </span>
    </button>
  );
}
