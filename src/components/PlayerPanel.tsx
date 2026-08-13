"use client";

import { COLOR_LABEL, PAWNS_PER_PLAYER } from "@/game/constants";
import type { Player, PlayerColor } from "@/game/types";

import { Dice } from "./Dice";

/** Meme degrade que les jetons : le panneau et les pions se repondent. */
const TOKEN: Record<PlayerColor, string> = {
  red: "bg-[radial-gradient(circle_at_32%_26%,#ec8a84_0%,#d4423d_54%,#8a2521_100%)]",
  green: "bg-[radial-gradient(circle_at_32%_26%,#7cc46b_0%,#47933a_54%,#265a1e_100%)]",
  yellow: "bg-[radial-gradient(circle_at_32%_26%,#f5c661_0%,#dd9c1e_54%,#8a5f08_100%)]",
  blue: "bg-[radial-gradient(circle_at_32%_26%,#6fa9e4_0%,#3579c4_54%,#1b4877_100%)]",
};

const FILL: Record<PlayerColor, string> = {
  red: "bg-ludo-red",
  green: "bg-ludo-green",
  yellow: "bg-ludo-yellow",
  blue: "bg-ludo-blue",
};

const ACTIVE_BORDER: Record<PlayerColor, string> = {
  red: "border-ludo-red/75",
  green: "border-ludo-green/75",
  yellow: "border-ludo-yellow/75",
  blue: "border-ludo-blue/75",
};

/** Lueur qui respire autour de la case dont c'est le tour. */
const ACTIVE_GLOW: Record<PlayerColor, string> = {
  red: "shadow-[0_0_0_1px_rgba(212,66,61,0.5),0_0_28px_-4px_rgba(212,66,61,0.85)]",
  green: "shadow-[0_0_0_1px_rgba(71,147,58,0.5),0_0_28px_-4px_rgba(71,147,58,0.85)]",
  yellow: "shadow-[0_0_0_1px_rgba(221,156,30,0.5),0_0_28px_-4px_rgba(221,156,30,0.85)]",
  blue: "shadow-[0_0_0_1px_rgba(53,121,196,0.5),0_0_28px_-4px_rgba(53,121,196,0.85)]",
};

const ACCENT: Record<PlayerColor, string> = {
  red: "text-ludo-red",
  green: "text-ludo-green",
  yellow: "text-ludo-yellow",
  blue: "text-ludo-blue",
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
 * Le panneau actif s'entoure d'une lueur de sa couleur — c'est le seul repere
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
  const done = rank !== null;

  const waiting = isActive && canRoll;

  return (
    <div
      className={[
        "relative flex items-center gap-2 rounded-2xl border p-2 transition-all duration-300 sm:gap-3 sm:p-2.5",
        // Liseré clair en haut : coherent avec le halo qui eclaire la page.
        "bg-table-700/85 shadow-[inset_0_1px_0_rgba(255,255,255,0.07)] backdrop-blur-sm",
        isActive ? ACTIVE_BORDER[player.color] : "border-white/5",
        !isActive && done ? "opacity-60" : "",
      ].join(" ")}
    >
      {/* Lueur qui respire : signale la main sans monopoliser l'attention. */}
      {isActive && (
        <span
          aria-hidden="true"
          className={`ludo-turn-glow pointer-events-none absolute inset-0 rounded-2xl ${ACTIVE_GLOW[player.color]}`}
        />
      )}

      {/* Reflet qui balaie la case, decoupe par un calque en surimpression. */}
      {isActive && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-hidden rounded-2xl"
        >
          <span className="ludo-sweep absolute inset-y-0 -left-8 w-8 bg-gradient-to-r from-transparent via-white/16 to-transparent" />
        </span>
      )}

      <span
        aria-hidden="true"
        className={[
          "relative h-8 w-8 shrink-0 rounded-full ring-1 ring-black/40 sm:h-9 sm:w-9",
          TOKEN[player.color],
        ].join(" ")}
      >
        <span className="absolute inset-[24%] rounded-full ring-1 ring-white/25" />
        <span className="absolute left-[19%] top-[15%] h-[24%] w-[24%] rounded-full bg-white/75" />
      </span>

      <div className="min-w-0 flex-1">
        <p className="truncate font-display text-sm font-semibold tracking-tight text-ink">
          {player.name}
        </p>
        <p className="truncate text-[11px] leading-tight text-ink-faint">
          {done
            ? `Termine — ${rank}${rank === 1 ? "er" : "e"}`
            : player.kind === "bot"
              ? "Automatique"
              : "Joueur"}
        </p>

        <div
          className="mt-1.5 flex gap-1"
          aria-label={`${homeCount} pion(s) au centre sur ${PAWNS_PER_PLAYER}`}
        >
          {Array.from({ length: PAWNS_PER_PLAYER }, (_, index) => (
            <span
              key={index}
              aria-hidden="true"
              className={[
                "h-1.5 w-3 rounded-full transition-colors duration-500 sm:w-4",
                index < homeCount ? FILL[player.color] : "bg-white/10",
              ].join(" ")}
            />
          ))}
        </div>
      </div>

      {/* Chevron qui pousse vers le de : dit ou cliquer, sans une ligne de texte. */}
      {waiting && !rolling && (
        <svg
          aria-hidden="true"
          viewBox="0 0 12 20"
          className={`ludo-nudge h-4 w-2.5 shrink-0 ${ACCENT[player.color]}`}
        >
          <path
            d="M2 2l8 8-8 8"
            fill="none"
            stroke="currentColor"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      )}

      {isActive ? (
        <span className="relative shrink-0">
          {/* Onde qui s'echappe du de tant qu'il attend un clic. */}
          {waiting && !rolling && (
            <span
              aria-hidden="true"
              className={`ludo-ping pointer-events-none absolute inset-0 rounded-xl border-2 ${ACCENT[player.color]}`}
              style={{ borderColor: "currentColor" }}
            />
          )}
          <Dice value={die} rolling={rolling} canRoll={canRoll} onRoll={onRoll} />
        </span>
      ) : (
        <span className="sr-only">{COLOR_LABEL[player.color]} attend son tour</span>
      )}
    </div>
  );
}
