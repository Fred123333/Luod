"use client";

import { COLOR_LABEL } from "@/game/constants";
import { homeCount } from "@/game/rules";
import type { GameState, Player } from "@/game/types";

import { Board } from "./Board";
import { PlayerPanel } from "./PlayerPanel";

/** Phrase affichee au-dessus du plateau : elle dit toujours quoi faire, ou qui attendre. */
function statusText(state: GameState, player: Player | null): string {
  if (state.phase === "finished") {
    const winner = state.ranking[0];
    return winner ? `${COLOR_LABEL[winner]} remporte la partie.` : "Partie terminee.";
  }
  if (!player) return "";

  const who = player.kind === "human" ? "A vous" : COLOR_LABEL[player.color];

  switch (state.phase) {
    case "rolling":
      return player.kind === "human" ? "A vous — lancez le de." : `${who} lance le de...`;
    case "choosing":
      return player.kind === "human" ? "Choisissez un pion a deplacer." : `${who} reflechit...`;
    case "animating":
      return `${who} avance.`;
    default:
      return "";
  }
}

interface GameScreenProps {
  state: GameState;
  player: Player | null;
  isRolling: boolean;
  canRoll: boolean;
  canSelect: boolean;
  roll: () => void;
  selectPawn: (pawnId: string) => void;
  reset: () => void;
}

/**
 * Assemblage des trois couches.
 *
 * La page entiere est une colonne flex de hauteur definie. Tout ce qui entoure
 * le plateau est `shrink-0` ; seul le plateau porte `flex-1`, il occupe donc
 * exactement la hauteur restante et ne peut pas deborder de l'ecran.
 */
export function GameScreen({
  state,
  player,
  isRolling,
  canRoll,
  canSelect,
  roll,
  selectPawn,
  reset,
}: GameScreenProps) {
  const topSeats = state.players.filter((p) => p.color === "red" || p.color === "green");
  const bottomSeats = state.players.filter((p) => p.color === "blue" || p.color === "yellow");

  const renderPanel = (seat: Player) => (
    <PlayerPanel
      key={seat.color}
      player={seat}
      isActive={player?.color === seat.color && state.phase !== "finished"}
      homeCount={homeCount(state.pawns, seat.color)}
      rank={state.ranking.indexOf(seat.color) >= 0 ? state.ranking.indexOf(seat.color) + 1 : null}
      die={state.die}
      rolling={isRolling}
      canRoll={canRoll}
      onRoll={roll}
    />
  );

  const status = statusText(state, player);

  return (
    <div className="ludo-rise flex h-full min-h-0 w-full flex-col gap-2 sm:gap-3">
      <header className="flex shrink-0 items-center justify-between gap-3">
        <div className="min-w-0">
          <h1 className="font-display text-lg font-semibold tracking-[-0.02em] text-ink sm:text-2xl">
            Ludo
          </h1>
          <p className="truncate text-[11px] uppercase tracking-[0.16em] text-ink-faint">
            {state.players.length} joueurs
          </p>
        </div>
        <button
          type="button"
          onClick={reset}
          className="shrink-0 rounded-xl border border-white/8 bg-table-700/70 px-3 py-2 text-xs text-ink-dim shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] transition hover:border-white/15 hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
        >
          Nouvelle partie
        </button>
      </header>

      <div className="flex min-h-0 flex-1 flex-col gap-2 sm:gap-3 lg:flex-row lg:gap-5">
        <div className="flex min-h-0 flex-1 flex-col gap-2 sm:gap-3">
          <div className="grid shrink-0 grid-cols-2 gap-2 sm:gap-3">{topSeats.map(renderPanel)}</div>

          {/* Seule zone extensible de la page : le plateau y tient toujours en entier. */}
          <div className="flex min-h-[11rem] flex-1 items-center justify-center">
            <Board
              pawns={state.pawns}
              legalMoves={state.legalMoves}
              selectable={canSelect}
              onSelect={selectPawn}
            />
          </div>

          <div className="grid shrink-0 grid-cols-2 gap-2 sm:gap-3">
            {bottomSeats.map(renderPanel)}
          </div>
        </div>

        <aside className="flex shrink-0 flex-col gap-3 lg:w-64 lg:min-h-0">
          <div
            aria-live="polite"
            className="shrink-0 rounded-2xl border border-white/8 bg-table-700/85 px-3 py-2.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.07)] backdrop-blur-sm sm:px-4 sm:py-3.5"
          >
            <p className="font-display text-sm font-medium tracking-tight text-ink">{status}</p>
            {state.phase === "finished" && state.ranking.length > 1 && (
              <ol className="mt-2 space-y-1 text-xs text-ink-dim">
                {state.ranking.map((color, index) => (
                  <li key={color}>
                    {index + 1}. {COLOR_LABEL[color]}
                  </li>
                ))}
              </ol>
            )}
          </div>

          {/* Le journal et le rappel des regles cedent la place au plateau sur petit ecran. */}
          <div className="hidden min-h-0 flex-1 flex-col gap-3 lg:flex">
            <div className="min-h-0 flex-1 overflow-y-auto rounded-2xl border border-white/5 bg-table-800/70 px-4 py-3.5">
              <h2 className="font-display text-xs uppercase tracking-[0.15em] text-ink-faint">
                Derniers coups
              </h2>
              <ul className="mt-2.5 space-y-1.5 text-xs leading-relaxed text-ink-dim">
                {state.log.length === 0 && (
                  <li className="text-ink-faint">Rien pour l&apos;instant.</li>
                )}
                {state.log.map((entry, index) => (
                  <li
                  key={`${index}-${entry}`}
                  className={index === 0 ? "text-ink" : "text-ink-faint"}
                >
                    {entry}
                  </li>
                ))}
              </ul>
            </div>

            <p className="shrink-0 px-1 text-xs leading-relaxed text-ink-faint">
              Il faut un 6 pour sortir un pion. Un 6, une capture ou une entree au centre donnent un
              tour bonus. Trois 6 de suite annulent le tour. Les cases etoilees protegent.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
