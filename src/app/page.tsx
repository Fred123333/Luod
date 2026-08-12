"use client";

import { GameScreen } from "@/components/GameScreen";
import { SetupScreen } from "@/components/SetupScreen";
import { useIsClient } from "@/hooks/useIsClient";
import { useLudoGame } from "@/hooks/useLudoGame";

/**
 * Toute la partie vit ici, cote client : aucune route serveur n'est appelee.
 *
 * `Game` est isole dans son propre composant pour n'etre monte qu'apres
 * l'hydratation : il peut ainsi lire `localStorage` des son premier rendu,
 * sans risque d'ecart entre le HTML du serveur et celui du navigateur.
 */
export default function Page() {
  const isClient = useIsClient();

  if (!isClient) {
    return (
      <div className="m-auto text-center text-sm text-ink-faint" role="status">
        Chargement de la partie...
      </div>
    );
  }

  return <Game />;
}

function Game() {
  const game = useLudoGame();

  if (game.state.phase === "setup") {
    return <SetupScreen onStart={game.startGame} />;
  }

  return (
    <GameScreen
      state={game.state}
      player={game.player}
      isRolling={game.isRolling}
      canRoll={game.canRoll}
      canSelect={game.canSelect}
      roll={game.roll}
      selectPawn={game.selectPawn}
      reset={game.reset}
    />
  );
}
