"use client";

import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from "react";

import { chooseBotMove } from "@/game/bot";
import { STEP_DURATION_MS } from "@/game/constants";
import { currentPlayer, gameReducer, initialState } from "@/game/reducer";
import type { GameState, Player } from "@/game/types";

const SAVE_KEY = "ludo:save:v1";

/** Duree du roulement du de avant que la valeur ne soit revelee. */
const ROLL_ANIMATION_MS = 480;
/** Temps de reflexion simule d'un adversaire automatique. */
const BOT_THINK_MS = 620;
/** Delai avant qu'un coup unique ne se joue tout seul. */
const AUTO_MOVE_MS = 320;

function rollDie(): number {
  return 1 + Math.floor(Math.random() * 6);
}

/** Verification minimale d'une sauvegarde avant de la reinjecter dans le reducteur. */
function isRestorable(value: unknown): value is GameState {
  if (typeof value !== "object" || value === null) return false;
  const candidate = value as Partial<GameState>;
  return (
    Array.isArray(candidate.players) &&
    candidate.players.length > 0 &&
    typeof candidate.pawns === "object" &&
    candidate.pawns !== null &&
    typeof candidate.phase === "string" &&
    candidate.phase !== "setup"
  );
}

/**
 * Etat de depart du reducteur : la partie sauvegardee si elle existe.
 *
 * Cette fonction n'est appelee qu'au montage, cote client uniquement — le
 * composant appelant est protege par `useIsClient`. Aucun ecart d'hydratation
 * n'est donc possible.
 */
function loadInitialState(): GameState {
  try {
    const raw = window.localStorage.getItem(SAVE_KEY);
    if (!raw) return initialState;

    const parsed: unknown = JSON.parse(raw);
    if (!isRestorable(parsed)) return initialState;

    // Une sauvegarde prise en pleine animation reprend au repos.
    return parsed.phase === "animating"
      ? { ...parsed, phase: "rolling", pending: null, legalMoves: [] }
      : parsed;
  } catch {
    return initialState;
  }
}

/**
 * Orchestre la partie cote client.
 *
 * Le reducteur reste pur : ce hook lui fournit l'aleatoire, le temps et la
 * persistance, c'est-a-dire tout ce qu'un moteur de jeu ne doit pas contenir.
 */
export function useLudoGame() {
  const [state, dispatch] = useReducer(gameReducer, undefined, loadInitialState);
  const [isRolling, setIsRolling] = useState(false);
  const rollingRef = useRef(false);

  // --- Sauvegarde continue ------------------------------------------------
  useEffect(() => {
    try {
      if (state.phase === "setup") window.localStorage.removeItem(SAVE_KEY);
      else window.localStorage.setItem(SAVE_KEY, JSON.stringify(state));
    } catch {
      // Stockage indisponible (navigation privee) : la partie reste jouable.
    }
  }, [state]);

  const player = useMemo(() => currentPlayer(state), [state]);

  const performRoll = useCallback(() => {
    if (rollingRef.current) return;
    rollingRef.current = true;
    setIsRolling(true);

    window.setTimeout(() => {
      rollingRef.current = false;
      setIsRolling(false);
      dispatch({ type: "roll", value: rollDie() });
    }, ROLL_ANIMATION_MS);
  }, []);

  // --- File d'animation : un pas de pion toutes les STEP_DURATION_MS ------
  useEffect(() => {
    if (state.phase !== "animating") return;
    const timer = window.setTimeout(() => dispatch({ type: "step" }), STEP_DURATION_MS);
    return () => window.clearTimeout(timer);
  }, [state.phase, state.pending]);

  // --- Lancer automatique des adversaires ---------------------------------
  useEffect(() => {
    if (state.phase !== "rolling" || player?.kind !== "bot") return;
    const timer = window.setTimeout(performRoll, BOT_THINK_MS);
    return () => window.clearTimeout(timer);
  }, [state.phase, state.turnIndex, state.lastEvent, player?.kind, performRoll]);

  // --- Choix automatique : bots, et coup unique des joueurs humains --------
  useEffect(() => {
    if (state.phase !== "choosing") return;

    const pawnId =
      player?.kind === "bot"
        ? chooseBotMove(state)
        : state.legalMoves.length === 1
          ? state.legalMoves[0]
          : null;

    if (!pawnId) return;

    const delay = player?.kind === "bot" ? BOT_THINK_MS : AUTO_MOVE_MS;
    const timer = window.setTimeout(() => dispatch({ type: "choose", pawnId }), delay);
    return () => window.clearTimeout(timer);
  }, [state, player?.kind]);

  // --- Commandes exposees a l'interface -----------------------------------
  const roll = useCallback(() => {
    if (state.phase !== "rolling" || player?.kind !== "human") return;
    performRoll();
  }, [state.phase, player?.kind, performRoll]);

  const selectPawn = useCallback(
    (pawnId: string) => {
      if (state.phase !== "choosing" || player?.kind !== "human") return;
      dispatch({ type: "choose", pawnId });
    },
    [state.phase, player?.kind],
  );

  const startGame = useCallback((players: Player[]) => {
    dispatch({ type: "start", players });
  }, []);

  const reset = useCallback(() => {
    try {
      window.localStorage.removeItem(SAVE_KEY);
    } catch {
      // Sans stockage, il n'y a rien a effacer.
    }
    dispatch({ type: "reset" });
  }, []);

  /** Vrai quand l'interface doit accepter un clic sur un pion. */
  const canSelect = state.phase === "choosing" && player?.kind === "human";
  /** Vrai quand le bouton de lancer doit etre actif. */
  const canRoll = state.phase === "rolling" && player?.kind === "human" && !isRolling;

  return {
    state,
    player,
    isRolling,
    canRoll,
    canSelect,
    roll,
    selectPawn,
    startGame,
    reset,
  };
}
