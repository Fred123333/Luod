"use client";

/** Positions occupees dans la grille 3x3, pour chaque face du de. */
const FACES: Record<number, readonly number[]> = {
  1: [4],
  2: [0, 8],
  3: [0, 4, 8],
  4: [0, 2, 6, 8],
  5: [0, 2, 4, 6, 8],
  6: [0, 2, 3, 5, 6, 8],
};

interface DiceProps {
  value: number | null;
  rolling: boolean;
  canRoll: boolean;
  onRoll: () => void;
}

export function Dice({ value, rolling, canRoll, onRoll }: DiceProps) {
  const face = rolling ? 6 : (value ?? 6);
  const dots = FACES[face] ?? FACES[6] ?? [];

  const hint = canRoll ? "Lancer le de" : value ? `De : ${value}` : "De";

  return (
    <button
      type="button"
      onClick={onRoll}
      disabled={!canRoll}
      title={hint}
      aria-label={hint}
      className={[
        "grid h-10 w-10 shrink-0 place-items-center rounded-lg border-2 border-table-500 bg-paper p-1 transition sm:h-12 sm:w-12 sm:rounded-xl sm:p-1.5",
        rolling ? "ludo-tumble" : "",
        canRoll
          ? "cursor-pointer border-ink/70 hover:-translate-y-0.5 hover:shadow-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
          : "cursor-default opacity-70",
      ].join(" ")}
    >
      <span className="grid h-full w-full grid-cols-3 grid-rows-3 gap-[2px]" aria-hidden="true">
        {Array.from({ length: 9 }, (_, index) => (
          <span
            key={index}
            className={`rounded-full ${dots.includes(index) ? "bg-table-900" : "bg-transparent"}`}
          />
        ))}
      </span>
    </button>
  );
}
