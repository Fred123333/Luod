"use client";

import { COLOR_LABEL, PAWNS_PER_PLAYER } from "@/game/constants";
import type { Player, PlayerColor } from "@/game/types";

import { Dice } from "./Dice";

const SWATCH: Record<PlayerColor, string> = {
  red: "bg-ludo-red",
  green: "bg-ludo-green",
  yellow: "bg-ludo-yellow",
  blue: "bg-ludo-blue",
};

const ACTIVE_RING: Record<PlayerColor, string> = {
  red: "ring-ludo-red",
  green: "ring-ludo-green",
  yellow: "ring-ludo-yellow",
  blue: "ring-ludo-blue",
};

interface PlayerPanelProps {
  player: Player;
  isActive: boolean;
  homeCount: number;
  rank: number | null;
  die: number | null;
  rolling: boolean;
  canRoll: boolean;
  onRoll: () => void;
}

/**
 * Couche 3 du rendu : l'identite d'un joueur et, quand c'est son tour, son de.
 * Le panneau actif porte un anneau de sa couleur — c'est le seul repere
 * dont un joueur a besoin pour savoir que la main lui revient.
 */
export function PlayerPanel({
  player,
  isActive,
  homeCount,
  rank,
  die,
  rolling,
  canRoll,
  onRoll,
}: PlayerPanelProps) {
  return (
    <div
      className={[
        "flex items-center gap-2 rounded-xl border border-table-600 bg-table-700 p-2 transition sm:gap-3 sm:p-2.5",
        isActive ? `ring-2 ring-offset-2 ring-offset-table-900 ${ACTIVE_RING[player.color]}` : "",
      ].join(" ")}
    >
      <span
        aria-hidden="true"
        className={`h-8 w-8 shrink-0 rounded-md border border-black/25 sm:h-10 sm:w-10 sm:rounded-lg ${SWATCH[player.color]}`}
      />

      <div className="min-w-0 flex-1">
        <p className="truncate font-display text-sm font-medium text-ink">{player.name}</p>
        <p className="truncate text-xs text-ink-faint">
          {rank !== null
            ? `Termine — ${rank}${rank === 1 ? "er" : "e"}`
            : player.kind === "bot"
              ? "Automatique"
              : "Joueur"}
        </p>

        <div className="mt-1 flex gap-1 sm:mt-1.5" aria-label={`${homeCount} pion(s) au centre sur ${PAWNS_PER_PLAYER}`}>
          {Array.from({ length: PAWNS_PER_PLAYER }, (_, index) => (
            <span
              key={index}
              aria-hidden="true"
              className={`h-1.5 w-3 rounded-full sm:w-4 ${
                index < homeCount ? SWATCH[player.color] : "bg-table-500"
              }`}
            />
          ))}
        </div>
      </div>

      {isActive ? (
        <Dice value={die} rolling={rolling} canRoll={canRoll} onRoll={onRoll} />
      ) : (
        <span className="sr-only">{COLOR_LABEL[player.color]} attend son tour</span>
      )}
    </div>
  );
}
