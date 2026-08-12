import { COLOR_LABEL, MAX_PROGRESS } from "./constants";
import {
  capturesAt,
  createPawns,
  hasFinished,
  legalMoves,
  orderedColors,
  sendHome,
  type PawnMap,
} from "./rules";
import type { GameAction, GameEvent, GameState, Pawn, Player, PlayerColor } from "./types";

const LOG_LIMIT = 8;

export const initialState: GameState = {
  phase: "setup",
  players: [],
  turnIndex: 0,
  pawns: {},
  die: null,
  consecutiveSixes: 0,
  legalMoves: [],
  pending: null,
  lastEvent: null,
  ranking: [],
  log: [],
};

/** Joueur dont c'est le tour, ou `null` hors partie. */
export function currentPlayer(state: GameState): Player | null {
  return state.players[state.turnIndex] ?? null;
}

function label(color: PlayerColor): string {
  return COLOR_LABEL[color];
}

function pushLog(log: readonly string[], message: string): string[] {
  return [message, ...log].slice(0, LOG_LIMIT);
}

/**
 * Index du prochain joueur, en sautant ceux qui ont deja rentre leurs 4 pions.
 * Retombe sur l'index de depart si plus personne ne peut jouer.
 */
function nextTurnIndex(players: readonly Player[], pawns: PawnMap, from: number): number {
  for (let offset = 1; offset <= players.length; offset += 1) {
    const index = (from + offset) % players.length;
    const player = players[index];
    if (player && !hasFinished(pawns, player.color)) return index;
  }
  return from;
}

/** Passe la main : remet le compteur de 6 a zero et attend un nouveau lancer. */
function handOver(state: GameState, pawns: PawnMap, event: GameEvent, message: string): GameState {
  return {
    ...state,
    pawns,
    phase: "rolling",
    turnIndex: nextTurnIndex(state.players, pawns, state.turnIndex),
    consecutiveSixes: 0,
    legalMoves: [],
    pending: null,
    lastEvent: event,
    log: pushLog(state.log, message),
  };
}

/**
 * Cloture un deplacement arrive a destination : capture, entree au centre,
 * fin de partie, puis attribution du tour suivant.
 *
 * Un tour bonus est accorde sur un 6, sur une capture, et sur l'entree d'un
 * pion au centre.
 */
function settleMove(state: GameState, pawns: PawnMap, moved: Pawn): GameState {
  let nextPawns = pawns;
  let events: string[] = [];
  let event: GameEvent = { type: "roll", color: moved.color, value: state.die ?? 0 };

  const reachedHome = moved.progress >= MAX_PROGRESS;
  const victims = reachedHome ? [] : capturesAt(nextPawns, moved);

  if (victims.length > 0) {
    nextPawns = sendHome(nextPawns, victims);
    const names = [...new Set(victims.map((victim) => label(victim.color)))];
    events = [`${label(moved.color)} capture ${names.join(" et ")}.`];
    event = { type: "capture", color: moved.color, victims: victims.map((v) => v.color) };
  }

  if (reachedHome) {
    nextPawns = { ...nextPawns, [moved.id]: { ...moved, state: "home", progress: MAX_PROGRESS } };
    events = [`${label(moved.color)} amene un pion au centre.`];
    event = { type: "home", color: moved.color };
  }

  let ranking = state.ranking;
  let justFinished = false;

  if (hasFinished(nextPawns, moved.color) && !ranking.includes(moved.color)) {
    ranking = [...ranking, moved.color];
    justFinished = true;
    events = [`${label(moved.color)} termine a la place ${ranking.length}.`];
    event = { type: "finish", color: moved.color };
  }

  const remaining = state.players.filter((player) => !ranking.includes(player.color));
  const gameOver = remaining.length <= 1;

  let log = state.log;
  for (const message of events) log = pushLog(log, message);

  if (gameOver) {
    return {
      ...state,
      pawns: nextPawns,
      phase: "finished",
      legalMoves: [],
      pending: null,
      ranking,
      lastEvent: { type: "gameOver" },
      log: pushLog(log, "Partie terminee."),
    };
  }

  const bonus = state.die === 6 || victims.length > 0 || reachedHome;

  // Un joueur qui vient de terminer ne conserve pas son tour bonus :
  // il n'a plus aucun pion a deplacer.
  if (bonus && !justFinished) {
    return {
      ...state,
      pawns: nextPawns,
      phase: "rolling",
      legalMoves: [],
      pending: null,
      ranking,
      lastEvent: event,
      log,
    };
  }

  return {
    ...state,
    pawns: nextPawns,
    phase: "rolling",
    turnIndex: nextTurnIndex(state.players, nextPawns, state.turnIndex),
    consecutiveSixes: 0,
    legalMoves: [],
    pending: null,
    ranking,
    lastEvent: event,
    log,
  };
}

/**
 * Reducteur du jeu : fonction pure, sans acces au DOM, sans aleatoire.
 *
 * La valeur du de arrive par l'action `roll`, jamais tiree ici. C'est ce qui
 * rend le moteur rejouable a l'identique et directement portable cote serveur
 * le jour ou un mode multijoueur en ligne est ajoute.
 */
export function gameReducer(state: GameState, action: GameAction): GameState {
  switch (action.type) {
    case "start": {
      const colors = orderedColors(action.players.map((player) => player.color));
      const players = colors.flatMap((color) => {
        const player = action.players.find((candidate) => candidate.color === color);
        return player ? [player] : [];
      });

      return {
        ...initialState,
        phase: "rolling",
        players,
        pawns: createPawns(colors),
        log: ["La partie commence."],
      };
    }

    case "roll": {
      if (state.phase !== "rolling") return state;
      const player = currentPlayer(state);
      if (!player) return state;

      const value = action.value;
      const sixes = value === 6 ? state.consecutiveSixes + 1 : 0;
      const rolled: GameState = { ...state, die: value, consecutiveSixes: sixes };

      if (sixes >= 3) {
        return handOver(
          rolled,
          state.pawns,
          { type: "burned", color: player.color },
          `${label(player.color)} fait trois 6 : tour annule.`,
        );
      }

      const moves = legalMoves(state.pawns, player.color, value);

      if (moves.length === 0) {
        return handOver(
          rolled,
          state.pawns,
          { type: "noMove", color: player.color },
          `${label(player.color)} fait ${value} : aucun coup possible.`,
        );
      }

      return {
        ...rolled,
        phase: "choosing",
        legalMoves: moves,
        lastEvent: { type: "roll", color: player.color, value },
        log: pushLog(state.log, `${label(player.color)} fait ${value}.`),
      };
    }

    case "choose": {
      if (state.phase !== "choosing") return state;
      if (!state.legalMoves.includes(action.pawnId)) return state;

      const pawn = state.pawns[action.pawnId];
      const die = state.die;
      if (!pawn || die === null) return state;

      // Sortie du garage : le pion se pose directement sur sa case de depart,
      // qui est securisee, donc sans capture ni animation pas a pas.
      if (pawn.state === "yard") {
        const released: Pawn = { ...pawn, state: "active", progress: 0 };
        const pawns: PawnMap = { ...state.pawns, [pawn.id]: released };

        return {
          ...state,
          pawns,
          phase: "rolling",
          legalMoves: [],
          pending: null,
          lastEvent: { type: "release", color: pawn.color },
          log: pushLog(state.log, `${label(pawn.color)} sort un pion.`),
        };
      }

      return {
        ...state,
        phase: "animating",
        legalMoves: [],
        pending: { pawnId: pawn.id, remaining: die },
      };
    }

    case "step": {
      if (state.phase !== "animating" || !state.pending) return state;

      const pawn = state.pawns[state.pending.pawnId];
      if (!pawn) return { ...state, phase: "rolling", pending: null };

      const moved: Pawn = { ...pawn, progress: pawn.progress + 1 };
      const pawns: PawnMap = { ...state.pawns, [moved.id]: moved };
      const remaining = state.pending.remaining - 1;

      if (remaining > 0) {
        return { ...state, pawns, pending: { pawnId: moved.id, remaining } };
      }

      return settleMove({ ...state, pawns, pending: null }, pawns, moved);
    }

    case "hydrate":
      return action.state;

    case "reset":
      return initialState;

    default:
      return state;
  }
}
