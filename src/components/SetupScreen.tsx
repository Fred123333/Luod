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

const SWATCH: Record<PlayerColor, string> = {
  red: "bg-ludo-red",
  green: "bg-ludo-green",
  yellow: "bg-ludo-yellow",
  blue: "bg-ludo-blue",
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
        <h1 className="mt-2 font-display text-4xl font-semibold tracking-tight text-ink">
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
            className="flex items-center gap-3 rounded-xl border border-table-600 bg-table-700 p-3"
          >
            <span
              aria-hidden="true"
              className={`h-9 w-9 shrink-0 rounded-lg border border-black/25 ${SWATCH[color]}`}
            />
            <span className="flex-1 font-display text-sm font-medium text-ink">
              {COLOR_LABEL[color]}
            </span>

            <div
              role="radiogroup"
              aria-label={`Place ${COLOR_LABEL[color]}`}
              className="flex gap-1 rounded-lg bg-table-800 p-1"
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
                        ? "bg-table-500 text-ink"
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
        className="mt-8 w-full rounded-xl bg-ink px-5 py-3.5 font-display text-sm font-medium text-table-900 transition hover:bg-white disabled:cursor-not-allowed disabled:bg-table-600 disabled:text-ink-faint focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
      >
        {enoughPlayers ? `Commencer a ${players.length}` : "Choisissez au moins deux couleurs"}
      </button>
    </div>
  );
}
