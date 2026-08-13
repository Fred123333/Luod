"use client";

import { useEffect, useRef, useState } from "react";

/** Positions occupees dans la grille 3x3, pour chaque face du de. */
const FACES: Record<number, readonly number[]> = {
  1: [4],
  2: [0, 8],
  3: [0, 4, 8],
  4: [0, 2, 6, 8],
  5: [0, 2, 4, 6, 8],
  6: [0, 2, 3, 5, 6, 8],
};

/** Cadence de defilement des faces pendant le lancer. */
const FACE_SWAP_MS = 65;
/** Duree d'un tour complet du de. La rotation boucle jusqu'a la revelation. */
const SPIN_MS = 540;
/** Duree du rebond qui accompagne l'apparition du resultat. */
const SETTLE_MS = 340;

/**
 * Rotation sur les trois axes : c'est la combinaison des trois qui donne
 * l'impression d'un de qui culbute, plutot que d'un carre qui pivote a plat.
 */
const SPIN_FRAMES: Keyframe[] = [
  { transform: "rotateX(0deg) rotateY(0deg) rotateZ(0deg)" },
  { transform: "rotateX(180deg) rotateY(90deg) rotateZ(45deg)" },
  { transform: "rotateX(360deg) rotateY(180deg) rotateZ(90deg)" },
];

/** Atterrissage : le de retombe, s'ecrase legerement, puis reprend sa forme. */
const SETTLE_FRAMES: Keyframe[] = [
  { transform: "rotateX(38deg) scale(1.16)", offset: 0 },
  { transform: "rotateX(-8deg) scale(0.94)", offset: 0.45 },
  { transform: "rotateX(0deg) scale(1)", offset: 1 },
];

function randomFace(): number {
  return 1 + Math.floor(Math.random() * 6);
}

function prefersReducedMotion(): boolean {
  return window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
}

interface DiceProps {
  value: number | null;
  rolling: boolean;
  canRoll: boolean;
  onRoll: () => void;
}

/**
 * Le de et son lancer.
 *
 * L'animation passe par la Web Animations API plutot que par des `@keyframes` :
 * la rotation doit boucler pendant une duree que ce composant ne connait pas
 * (elle est decidee par `useLudoGame`), puis s'arreter net a la revelation.
 * Une animation CSS de duree fixe ne peut pas suivre ; `element.animate()` se
 * lance et s'annule au bon moment, sans dupliquer la constante de temps.
 */
export function Dice({ value, rolling, canRoll, onRoll }: DiceProps) {
  const [preview, setPreview] = useState(6);
  const cubeRef = useRef<HTMLSpanElement>(null);
  const wasRolling = useRef(false);

  // Defilement des faces : c'est lui qui donne l'illusion du de qui roule.
  useEffect(() => {
    if (!rolling) return;
    const timer = window.setInterval(() => setPreview(randomFace()), FACE_SWAP_MS);
    return () => window.clearInterval(timer);
  }, [rolling]);

  // Culbute pendant le lancer, rebond a l'arrivee.
  useEffect(() => {
    const cube = cubeRef.current;
    // jsdom n'implemente pas `animate` : le composant reste rendu, sans mouvement.
    if (!cube || typeof cube.animate !== "function") return;

    if (rolling) {
      wasRolling.current = true;
      if (prefersReducedMotion()) return;
      const spin = cube.animate(SPIN_FRAMES, {
        duration: SPIN_MS,
        iterations: Infinity,
        easing: "linear",
      });
      return () => spin.cancel();
    }

    if (!wasRolling.current) return;
    wasRolling.current = false;
    if (prefersReducedMotion()) return;
    cube.animate(SETTLE_FRAMES, { duration: SETTLE_MS, easing: "cubic-bezier(0.22,1.2,0.4,1)" });
  }, [rolling]);

  const face = rolling ? preview : (value ?? 6);
  const dots = FACES[face] ?? FACES[6] ?? [];
  const hint = canRoll ? "Lancer le de" : rolling ? "Le de roule" : value ? `De : ${value}` : "De";

  return (
    <button
      type="button"
      onClick={onRoll}
      disabled={!canRoll}
      title={hint}
      aria-label={hint}
      aria-live="polite"
      className={[
        "relative h-10 w-10 shrink-0 rounded-xl p-0 [perspective:520px] transition-transform duration-200 sm:h-12 sm:w-12",
        canRoll
          ? "cursor-pointer hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ink"
          : "cursor-default",
      ].join(" ")}
    >
      {/* Halo discret : signale que le de attend un clic, sans clignoter. */}
      {canRoll && !rolling && (
        <span
          aria-hidden="true"
          className="ludo-beacon absolute -inset-1 rounded-2xl bg-ink/25 blur-[2px]"
        />
      )}

      <span
        ref={cubeRef}
        aria-hidden="true"
        className={[
          "relative grid h-full w-full place-items-center rounded-[26%]",
          "bg-[linear-gradient(150deg,#ffffff_0%,#f7f4ed_46%,#ded7c7_100%)]",
          "shadow-[inset_0_1px_0_rgba(255,255,255,0.9),inset_0_-2px_3px_rgba(122,110,88,0.35),0_2px_0_rgba(0,0,0,0.28),0_6px_12px_-4px_rgba(0,0,0,0.6)]",
          canRoll ? "" : "opacity-75 saturate-50",
        ].join(" ")}
      >
        <span className="grid h-[68%] w-[68%] grid-cols-3 grid-rows-3 gap-[9%]">
          {Array.from({ length: 9 }, (_, index) =>
            dots.includes(index) ? (
              <span
                key={index}
                data-pip=""
                className="rounded-full bg-[radial-gradient(circle_at_32%_28%,#4a5164_0%,#171c27_62%,#0b0e14_100%)] shadow-[inset_0_-0.5px_1px_rgba(255,255,255,0.35),0_0.5px_0_rgba(255,255,255,0.5)]"
              />
            ) : (
              <span key={index} />
            ),
          )}
        </span>
      </span>
    </button>
  );
}
