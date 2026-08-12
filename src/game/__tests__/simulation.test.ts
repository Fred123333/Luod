import { describe, expect, it } from "vitest";

import { chooseBotMove } from "../bot";
import { gameReducer, initialState } from "../reducer";
import { createPawns } from "../rules";
import type { GameState, Player, PlayerColor } from "../types";

const COLORS: PlayerColor[] = ["red", "green", "yellow", "blue"];
const PLAYERS: Player[] = COLORS.map((color) => ({ color, kind: "bot", name: color }));

/** Generateur deterministe : un echec de simulation est reproductible par sa graine. */
function makeDice(seed: number): () => number {
  let value = seed;
  return () => {
    value = (value * 1103515245 + 12345) % 2147483648;
    return 1 + ((value >>> 8) % 6);
  };
}

/** Deroule une partie entiere en pilotant les quatre couleurs par le bareme du bot. */
function playFullGame(seed: number, budget = 20000): GameState {
  let state: GameState = {
    ...initialState,
    phase: "rolling",
    players: PLAYERS,
    pawns: createPawns(COLORS),
  };

  const nextDie = makeDice(seed);

  for (let action = 0; action < budget && state.phase !== "finished"; action += 1) {
    if (state.phase === "rolling") {
      state = gameReducer(state, { type: "roll", value: nextDie() });
    } else if (state.phase === "choosing") {
      const pawnId = chooseBotMove(state);
      if (!pawnId) break;
      state = gameReducer(state, { type: "choose", pawnId });
    } else if (state.phase === "animating") {
      state = gameReducer(state, { type: "step" });
    } else {
      break;
    }
  }

  return state;
}

describe("parties completes", () => {
  it("mene 300 parties a leur terme sans blocage", () => {
    for (let seed = 1; seed <= 300; seed += 1) {
      const state = playFullGame(seed);

      expect(state.phase, `graine ${seed}`).toBe("finished");
      // Avec quatre joueurs, la partie s'arrete des qu'il ne reste qu'un retardataire.
      expect(state.ranking.length, `graine ${seed}`).toBeGreaterThanOrEqual(COLORS.length - 1);
      expect(new Set(state.ranking).size, `graine ${seed}`).toBe(state.ranking.length);
    }
  });

  it("respecte l'invariant des 4 pions par couleur", () => {
    const state = playFullGame(42);

    for (const color of COLORS) {
      const owned = Object.values(state.pawns).filter((pawn) => pawn.color === color);
      expect(owned).toHaveLength(4);
      for (const pawn of owned) {
        expect(pawn.progress).toBeGreaterThanOrEqual(0);
        expect(pawn.progress).toBeLessThanOrEqual(56);
      }
    }
  });
});
