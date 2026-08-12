import { isSafeIndex, trackIndexOf } from "./board";
import { MAX_PROGRESS } from "./constants";
import { capturesAt } from "./rules";
import type { GameState, Pawn } from "./types";

interface Evaluation {
  pawnId: string;
  score: number;
  progress: number;
}

/**
 * Barème de l'adversaire automatique, du plus urgent au moins urgent.
 * Volontairement lisible et ajustable : chaque ligne est une intention de jeu.
 */
const WEIGHT = {
  capture: 1000,
  reachHome: 800,
  leaveYard: 400,
  landSafe: 120,
  enterLane: 90,
  escapeThreat: 60,
} as const;

/** Distance en cases separant un pion adverse situe derriere `target`. */
function threatBehind(state: GameState, target: Pawn): boolean {
  const index = trackIndexOf(target.color, target.progress);
  if (index === null || isSafeIndex(index)) return false;

  return Object.values(state.pawns).some((other) => {
    if (other.color === target.color || other.state !== "active") return false;
    const otherIndex = trackIndexOf(other.color, other.progress);
    if (otherIndex === null) return false;
    const gap = (index - otherIndex + 52) % 52;
    return gap >= 1 && gap <= 6;
  });
}

function evaluate(state: GameState, pawnId: string, die: number): Evaluation {
  const pawn = state.pawns[pawnId];
  if (!pawn) return { pawnId, score: -Infinity, progress: 0 };

  if (pawn.state === "yard") {
    return { pawnId, score: WEIGHT.leaveYard, progress: 0 };
  }

  const target: Pawn = { ...pawn, progress: pawn.progress + die };
  let score = 0;

  if (target.progress >= MAX_PROGRESS) {
    score += WEIGHT.reachHome;
  } else {
    const victims = capturesAt(state.pawns, target);
    if (victims.length > 0) score += WEIGHT.capture * victims.length;

    const index = trackIndexOf(target.color, target.progress);
    if (index === null) {
      score += WEIGHT.enterLane;
    } else if (isSafeIndex(index)) {
      score += WEIGHT.landSafe;
    }

    if (threatBehind(state, pawn)) score += WEIGHT.escapeThreat;
  }

  return { pawnId, score, progress: target.progress };
}

/**
 * Choisit le coup de l'adversaire automatique parmi les coups legaux.
 *
 * A score egal, le pion le plus avance est prefere : cela concentre l'effort
 * sur les pions proches du but plutot que de les eparpiller sur le circuit.
 */
export function chooseBotMove(state: GameState): string | null {
  if (state.legalMoves.length === 0 || state.die === null) return null;

  const ranked = state.legalMoves
    .map((pawnId) => evaluate(state, pawnId, state.die as number))
    .sort((a, b) => b.score - a.score || b.progress - a.progress);

  return ranked[0]?.pawnId ?? null;
}
