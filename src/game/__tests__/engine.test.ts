import { describe, expect, it } from "vitest";

import { cellOf, roleOf, trackIndexOf } from "../board";
import {
  BOARD_SIZE,
  HOME_SLOT,
  MAX_PROGRESS,
  START_OFFSET,
  TRACK,
  TRACK_LENGTH,
} from "../constants";
import { gameReducer, initialState } from "../reducer";
import { createPawns, legalMoves, type PawnMap } from "../rules";
import type { GameState, Pawn, Player, PlayerColor } from "../types";

const PLAYERS: Player[] = [
  { color: "red", kind: "human", name: "Rouge" },
  { color: "green", kind: "human", name: "Vert" },
];

function makeState(overrides: Partial<GameState> = {}): GameState {
  return {
    ...initialState,
    phase: "rolling",
    players: PLAYERS,
    pawns: createPawns(["red", "green"]),
    ...overrides,
  };
}

/** Place un pion sur le circuit a un avancement donne. */
function place(pawns: PawnMap, id: string, progress: number): PawnMap {
  const pawn = pawns[id];
  if (!pawn) throw new Error(`pion inconnu: ${id}`);
  const moved: Pawn = { ...pawn, state: "active", progress };
  return { ...pawns, [id]: moved };
}

/** Joue un deplacement complet : choix du pion puis lecture case par case. */
function playMove(state: GameState, pawnId: string): GameState {
  let next = gameReducer(state, { type: "choose", pawnId });
  let guard = 0;
  while (next.phase === "animating" && guard < 20) {
    next = gameReducer(next, { type: "step" });
    guard += 1;
  }
  return next;
}

describe("geometrie du plateau", () => {
  it("decrit 52 cases distinctes sur le circuit", () => {
    expect(TRACK).toHaveLength(TRACK_LENGTH);
    const unique = new Set(TRACK.map((cell) => `${cell.row}:${cell.col}`));
    expect(unique.size).toBe(TRACK_LENGTH);
  });

  it("reste dans les limites de la grille 15x15", () => {
    for (const cell of TRACK) {
      expect(cell.row).toBeGreaterThanOrEqual(0);
      expect(cell.row).toBeLessThan(BOARD_SIZE);
      expect(cell.col).toBeGreaterThanOrEqual(0);
      expect(cell.col).toBeLessThan(BOARD_SIZE);
    }
  });

  it("espace les quatre departs de 13 cases", () => {
    expect(START_OFFSET.green - START_OFFSET.red).toBe(13);
    expect(START_OFFSET.yellow - START_OFFSET.green).toBe(13);
    expect(START_OFFSET.blue - START_OFFSET.yellow).toBe(13);
  });

  it("affecte un role unique a chacune des 225 cases", () => {
    const tally = { yard: 0, center: 0, lane: 0, track: 0, void: 0 };
    for (let row = 0; row < BOARD_SIZE; row += 1) {
      for (let col = 0; col < BOARD_SIZE; col += 1) {
        tally[roleOf(row, col).kind] += 1;
      }
    }
    expect(tally).toEqual({ yard: 144, center: 9, lane: 20, track: 52, void: 0 });
  });

  it("sort du circuit apres 50 pas et rejoint le centre au 56e", () => {
    expect(trackIndexOf("red", 50)).toBe(50);
    expect(trackIndexOf("red", 51)).toBeNull();

    const pawn: Pawn = { id: "red-0", color: "red", slot: 0, state: "active", progress: 51 };
    expect(cellOf(pawn)).toEqual({ row: 7, col: 1 });
    // Un pion arrive stationne sur SA place, distincte de celles de ses trois voisins.
    expect(cellOf({ ...pawn, progress: MAX_PROGRESS })).toEqual(HOME_SLOT.red[0]);

    const parked = [0, 1, 2, 3].map((slot) =>
      cellOf({ ...pawn, slot, state: "home", progress: MAX_PROGRESS }),
    );
    expect(new Set(parked.map((c) => `${c.row}:${c.col}`)).size).toBe(4);
  });
});

describe("coups legaux", () => {
  it("n'ouvre le garage que sur un 6", () => {
    const pawns = createPawns(["red"]);
    expect(legalMoves(pawns, "red", 4)).toHaveLength(0);
    expect(legalMoves(pawns, "red", 6)).toHaveLength(4);
  });

  it("exige le compte exact pour atteindre le centre", () => {
    const pawns = place(createPawns(["red"]), "red-0", 54);
    expect(legalMoves(pawns, "red", 3)).not.toContain("red-0");
    expect(legalMoves(pawns, "red", 2)).toContain("red-0");
  });

  it("immobilise un pion arrive", () => {
    let pawns = createPawns(["red"]);
    pawns = { ...pawns, "red-0": { ...pawns["red-0"]!, state: "home", progress: MAX_PROGRESS } };
    expect(legalMoves(pawns, "red", 6)).not.toContain("red-0");
  });
});

describe("captures", () => {
  it("renvoie au garage un adversaire sur case ordinaire", () => {
    // Index absolu 5 : le rouge y arrive a l'avancement 5, le vert a l'avancement 44.
    let pawns = place(createPawns(["red", "green"]), "red-0", 3);
    pawns = place(pawns, "green-0", 44);

    const rolled = gameReducer(makeState({ pawns }), { type: "roll", value: 2 });
    const settled = playMove(rolled, "red-0");

    expect(settled.pawns["green-0"]?.state).toBe("yard");
    expect(settled.pawns["red-0"]?.progress).toBe(5);
    // La capture accorde un tour bonus : le rouge rejoue.
    expect(settled.players[settled.turnIndex]?.color).toBe<PlayerColor>("red");
  });

  it("protege un adversaire sur case securisee", () => {
    // Index absolu 8, marque d'une etoile.
    let pawns = place(createPawns(["red", "green"]), "red-0", 5);
    pawns = place(pawns, "green-0", 47);

    const rolled = gameReducer(makeState({ pawns }), { type: "roll", value: 3 });
    const settled = playMove(rolled, "red-0");

    expect(settled.pawns["green-0"]?.state).toBe("active");
    expect(settled.players[settled.turnIndex]?.color).toBe<PlayerColor>("green");
  });
});

describe("enchainement des tours", () => {
  it("passe la main quand aucun coup n'est possible", () => {
    const next = gameReducer(makeState(), { type: "roll", value: 3 });
    expect(next.phase).toBe("rolling");
    expect(next.players[next.turnIndex]?.color).toBe<PlayerColor>("green");
  });

  it("accorde un tour bonus apres un 6", () => {
    const rolled = gameReducer(makeState(), { type: "roll", value: 6 });
    expect(rolled.phase).toBe("choosing");

    const released = gameReducer(rolled, { type: "choose", pawnId: "red-0" });
    expect(released.pawns["red-0"]?.state).toBe("active");
    expect(released.players[released.turnIndex]?.color).toBe<PlayerColor>("red");
  });

  it("annule le tour au troisieme 6 consecutif", () => {
    const state = makeState({ consecutiveSixes: 2 });
    const next = gameReducer(state, { type: "roll", value: 6 });

    expect(next.lastEvent?.type).toBe("burned");
    expect(next.consecutiveSixes).toBe(0);
    expect(next.players[next.turnIndex]?.color).toBe<PlayerColor>("green");
  });

  it("declare la partie terminee quand une couleur rentre ses quatre pions", () => {
    let pawns = createPawns(["red", "green"]);
    for (const slot of [0, 1, 2]) {
      const id = `red-${slot}`;
      pawns = { ...pawns, [id]: { ...pawns[id]!, state: "home", progress: MAX_PROGRESS } };
    }
    pawns = place(pawns, "red-3", 54);

    const rolled = gameReducer(makeState({ pawns }), { type: "roll", value: 2 });
    const settled = playMove(rolled, "red-3");

    expect(settled.phase).toBe("finished");
    expect(settled.ranking).toEqual<PlayerColor[]>(["red"]);
  });
});

describe("purete du reducteur", () => {
  it("ne modifie jamais l'etat recu", () => {
    const state = makeState();
    const snapshot = JSON.stringify(state);
    gameReducer(state, { type: "roll", value: 6 });
    expect(JSON.stringify(state)).toBe(snapshot);
  });
});
