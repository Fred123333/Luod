"use client";

import { useSyncExternalStore } from "react";

/** Aucun changement externe a surveiller : la valeur ne bascule qu'une fois. */
function subscribe(): () => void {
  return () => {};
}

/**
 * Vrai une fois l'hydratation terminee, faux pendant le rendu serveur et le
 * premier rendu client.
 *
 * C'est la maniere idiomatique de differer un composant qui lit une source
 * externe (ici `localStorage`) : contrairement a un drapeau pose dans un
 * `useEffect`, elle ne declenche pas de rendu en cascade et ne peut pas
 * produire d'ecart d'hydratation.
 */
export function useIsClient(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
}
