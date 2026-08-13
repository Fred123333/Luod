// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { Board } from "@/components/Board";
import { Dice } from "@/components/Dice";
import { GameScreen } from "@/components/GameScreen";
import { SetupScreen } from "@/components/SetupScreen";
import { BOARD_SIZE, MAX_PROGRESS } from "@/game/constants";
import { initialState } from "@/game/reducer";
import { createPawns } from "@/game/rules";
import type { GameState, Player } from "@/game/types";

afterEach(cleanup);

const PLAYERS: Player[] = [
  { color: "red", kind: "human", name: "Rouge" },
  { color: "green", kind: "bot", name: "Vert" },
  { color: "yellow", kind: "bot", name: "Jaune" },
  { color: "blue", kind: "bot", name: "Bleu" },
];

function playingState(overrides: Partial<GameState> = {}): GameState {
  return {
    ...initialState,
    phase: "choosing",
    players: PLAYERS,
    pawns: createPawns(["red", "green", "yellow", "blue"]),
    die: 6,
    legalMoves: ["red-0", "red-1", "red-2", "red-3"],
    ...overrides,
  };
}

const noop = () => {};

describe("plateau", () => {
  it("dessine la surface en un seul SVG et 16 pions", () => {
    const pawns = createPawns(["red", "green", "yellow", "blue"]);
    const { container } = render(
      <Board pawns={pawns} legalMoves={[]} selectable={false} onSelect={noop} />,
    );

    const surface = container.querySelector("svg");
    expect(surface?.getAttribute("viewBox")).toBe(`0 0 ${BOARD_SIZE} ${BOARD_SIZE}`);
    // 52 cases de circuit + 20 de couloir + 4 panneaux de garage
    // + le contour du centre, tous traces a 1 pixel constant.
    expect(surface?.querySelectorAll("rect[vector-effect='non-scaling-stroke']")).toHaveLength(
      52 + 20 + 4 + 1,
    );
    expect(screen.getAllByRole("button", { hidden: true })).toHaveLength(16);
  });

  it("borne le plateau par la hauteur ET par la largeur", () => {
    const { container } = render(
      <Board pawns={createPawns(["red"])} legalMoves={[]} selectable={false} onSelect={noop} />,
    );

    // Sans ces quatre contraintes le carre deborde de l'ecran dans un sens ou l'autre.
    const root = container.querySelector("[role='group']");
    for (const rule of ["aspect-square", "h-full", "max-h-full", "max-w-full"]) {
      expect(root?.className).toContain(rule);
    }
  });

  it("n'active que les pions jouables", () => {
    const pawns = createPawns(["red", "green"]);
    render(
      <Board pawns={pawns} legalMoves={["red-0"]} selectable onSelect={noop} />,
    );

    const playable = screen.getByRole("button", { name: /Deplacer Rouge, pion 1/ });
    const idle = screen.getByRole("button", { name: "Rouge, pion 2" });
    expect((playable as HTMLButtonElement).disabled).toBe(false);
    expect((idle as HTMLButtonElement).disabled).toBe(true);
  });

  it("garde les pions empiles a l'interieur du plateau", () => {
    // Trois pions bleus sur la case (6,0) : sans bornage, l'eventail deborde a gauche.
    let pawns = createPawns(["blue"]);
    for (const slot of [0, 1, 2]) {
      const id = `blue-${slot}`;
      pawns = { ...pawns, [id]: { ...pawns[id]!, state: "active", progress: 12 } };
    }

    render(<Board pawns={pawns} legalMoves={[]} selectable={false} onSelect={noop} />);

    for (const button of screen.getAllByRole("button", { hidden: true })) {
      const { left, top } = (button as HTMLElement).style;
      expect(Number.parseFloat(left)).toBeGreaterThanOrEqual(0);
      expect(Number.parseFloat(top)).toBeGreaterThanOrEqual(0);
      // Une case fait 100/15 % : le pion doit rester entierement dans la grille.
      expect(Number.parseFloat(left)).toBeLessThanOrEqual(100 - 100 / 15 + 0.01);
      expect(Number.parseFloat(top)).toBeLessThanOrEqual(100 - 100 / 15 + 0.01);
    }
  });

  it("gare les quatre pions arrives sur des places distinctes", () => {
    let pawns = createPawns(["red"]);
    for (const slot of [0, 1, 2, 3]) {
      const id = `red-${slot}`;
      pawns = { ...pawns, [id]: { ...pawns[id]!, state: "home", progress: MAX_PROGRESS } };
    }

    render(<Board pawns={pawns} legalMoves={[]} selectable={false} onSelect={noop} />);

    const spots = screen.getAllByRole("button", { hidden: true }).map((b) => {
      const { left, top } = (b as HTMLElement).style;
      return `${left}|${top}`;
    });

    // Aucun pion ne doit se cacher derriere un autre au centre.
    expect(new Set(spots).size).toBe(4);
  });

  it("transmet le pion choisi", async () => {
    const onSelect = vi.fn();
    render(
      <Board
        pawns={createPawns(["red"])}
        legalMoves={["red-2"]}
        selectable
        onSelect={onSelect}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: /Deplacer Rouge, pion 3/ }));
    expect(onSelect).toHaveBeenCalledWith("red-2");
  });
});

describe("de", () => {
  it("affiche le bon nombre de points pour chaque face", () => {
    for (const [value, expected] of [[1, 1], [2, 2], [3, 3], [4, 4], [5, 5], [6, 6]] as const) {
      const { container, unmount } = render(
        <Dice value={value} rolling={false} canRoll={false} onRoll={noop} />,
      );
      expect(container.querySelectorAll("[data-pip]")).toHaveLength(expected);
      unmount();
    }
  });

  it("change de libelle selon l'etat du lancer", () => {
    const { rerender } = render(<Dice value={null} rolling={false} canRoll onRoll={noop} />);
    expect(screen.getByRole("button", { name: "Lancer le de" })).toBeTruthy();

    rerender(<Dice value={null} rolling canRoll={false} onRoll={noop} />);
    expect(screen.getByRole("button", { name: "Le de roule" })).toBeTruthy();

    rerender(<Dice value={4} rolling={false} canRoll={false} onRoll={noop} />);
    expect(screen.getByRole("button", { name: "De : 4" })).toBeTruthy();
  });
});

describe("ecran de jeu", () => {
  it("affiche un panneau par joueur et le de du joueur actif", () => {
    render(
      <GameScreen
        state={playingState({ phase: "rolling" })}
        player={PLAYERS[0]!}
        isRolling={false}
        canRoll
        canSelect={false}
        roll={noop}
        selectPawn={noop}
        reset={noop}
      />,
    );

    for (const player of PLAYERS) {
      expect(screen.getByText(player.name)).toBeTruthy();
    }
    expect((screen.getByRole("button", { name: "Lancer le de" }) as HTMLButtonElement).disabled)
      .toBe(false);
    expect(screen.getByText(/lancez le de/i)).toBeTruthy();
  });

  it("annonce le vainqueur en fin de partie", () => {
    let pawns = createPawns(["red", "green"]);
    for (const slot of [0, 1, 2, 3]) {
      const id = `red-${slot}`;
      pawns = { ...pawns, [id]: { ...pawns[id]!, state: "home", progress: MAX_PROGRESS } };
    }

    render(
      <GameScreen
        state={playingState({ phase: "finished", pawns, ranking: ["red"] })}
        player={null}
        isRolling={false}
        canRoll={false}
        canSelect={false}
        roll={noop}
        selectPawn={noop}
        reset={noop}
      />,
    );

    expect(screen.getByText("Rouge remporte la partie.")).toBeTruthy();
  });
});

describe("ecran de configuration", () => {
  it("demarre avec les couleurs selectionnees", () => {
    const onStart = vi.fn();
    render(<SetupScreen onStart={onStart} />);

    // Reglage par defaut : un joueur humain et trois adversaires automatiques.
    fireEvent.click(screen.getByRole("button", { name: "Commencer a 4" }));
    expect(onStart).toHaveBeenCalledTimes(1);

    const players = onStart.mock.calls[0]?.[0] as Player[];
    expect(players).toHaveLength(4);
    expect(players[0]).toMatchObject({ color: "red", kind: "human" });
  });

  it("refuse de demarrer en dessous de deux couleurs", () => {
    render(<SetupScreen onStart={noop} />);

    for (const color of ["Vert", "Jaune", "Bleu"]) {
      const group = screen.getByRole("radiogroup", { name: `Place ${color}` });
      fireEvent.click(within(group).getByRole("radio", { name: "Absent" }));
    }

    const start = screen.getByRole("button", { name: /au moins deux couleurs/ });
    expect((start as HTMLButtonElement).disabled).toBe(true);
  });
});
