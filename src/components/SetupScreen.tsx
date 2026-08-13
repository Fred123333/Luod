"use client";

import { useMemo, useState } from "react";

import { COLOR_LABEL, PLAYER_ORDER } from "@/game/constants";
import type { Player, PlayerColor } from "@/game/types";

type Seat = "off" | "human" | "bot";

const SEAT_LABEL: Record<Seat, string> = {
  off: "Absent",
  human: "Joueur",
  bot: "Automatique",
};

/** Meme degrade que les jetons du plateau. */
const TOKEN: Record<PlayerColor, string> = {
  red: "bg-[radial-gradient(circle_at_32%_26%,#ec8a84_0%,#d4423d_54%,#8a2521_100%)]",
  green: "bg-[radial-gradient(circle_at_32%_26%,#7cc46b_0%,#47933a_54%,#265a1e_100%)]",
  yellow: "bg-[radial-gradient(circle_at_32%_26%,#f5c661_0%,#dd9c1e_54%,#8a5f08_100%)]",
  blue: "bg-[radial-gradient(circle_at_32%_26%,#6fa9e4_0%,#3579c4_54%,#1b4877_100%)]",
};

const DEFAULT_SEATS: Record<PlayerColor, Seat> = {
  red: "human",
  green: "bot",
  yellow: "bot",
  blue: "bot",
};

interface SetupScreenProps {
  onStart: (players: Player[]) => void;
}

export function SetupScreen({ onStart }: SetupScreenProps) {
  const [seats, setSeats] = useState<Record<PlayerColor, Seat>>(DEFAULT_SEATS);

  const players = useMemo<Player[]>(
    () =>
      PLAYER_ORDER.filter((color) => seats[color] !== "off").map((color) => ({
        color,
        kind: seats[color] === "human" ? "human" : "bot",
        name: COLOR_LABEL[color],
      })),
    [seats],
  );

  const enoughPlayers = players.length >= 2;

  return (
    <div className="ludo-rise m-auto w-full max-w-lg py-4">
      <header className="mb-8">
        <p className="font-display text-xs uppercase tracking-[0.2em] text-ink-faint">
          Nouvelle partie
        </p>
        <h1 className="mt-2 font-display text-4xl font-semibold tracking-[-0.03em] text-ink">
          Qui joue ?
        </h1>
        <p className="mt-2 text-sm text-ink-dim">
          Deux couleurs au minimum. Les places automatiques jouent seules.
        </p>
      </header>

      <ul className="space-y-2">
        {PLAYER_ORDER.map((color) => (
          <li
            key={color}
            className="flex items-center gap-3 rounded-2xl border border-white/6 bg-table-700/80 p-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] transition hover:border-white/12"
          >
            <span
              aria-hidden="true"
              className={`relative h-9 w-9 shrink-0 rounded-full ring-1 ring-black/40 ${TOKEN[color]}`}
            >
              <span className="absolute inset-[24%] rounded-full ring-1 ring-white/25" />
              <span className="absolute left-[19%] top-[15%] h-[24%] w-[24%] rounded-full bg-white/75" />
            </span>
            <span className="flex-1 font-display text-sm font-medium text-ink">
              {COLOR_LABEL[color]}
            </span>

            <div
              role="radiogroup"
              aria-label={`Place ${COLOR_LABEL[color]}`}
              className="flex gap-1 rounded-xl bg-table-900/70 p-1 ring-1 ring-inset ring-white/5"
            >
              {(Object.keys(SEAT_LABEL) as Seat[]).map((seat) => {
                const active = seats[color] === seat;
                return (
                  <button
                    key={seat}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => setSeats((prev) => ({ ...prev, [color]: seat }))}
                    className={[
                      "rounded-md px-2.5 py-1.5 text-xs transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink",
                      active
                        ? "bg-table-500 text-ink shadow-[inset_0_1px_0_rgba(255,255,255,0.12)]"
                        : "text-ink-faint hover:text-ink-dim",
                    ].join(" ")}
                  >
                    {SEAT_LABEL[seat]}
                  </button>
                );
              })}
            </div>
          </li>
        ))}
      </ul>

      <button
        type="button"
        disabled={!enoughPlayers}
        onClick={() => onStart(players)}
        className="mt-8 w-full rounded-2xl bg-ink px-5 py-3.5 font-display text-sm font-semibold tracking-tight text-table-950 shadow-[0_10px_28px_-12px_rgba(243,246,251,0.6)] transition hover:bg-white hover:shadow-[0_14px_34px_-12px_rgba(243,246,251,0.75)] disabled:cursor-not-allowed disabled:bg-table-600 disabled:text-ink-faint disabled:shadow-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
      >
        {enoughPlayers ? `Commencer a ${players.length}` : "Choisissez au moins deux couleurs"}
      </button>
    </div>
  );
}
