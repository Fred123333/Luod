/**
 * Fond d'ecran de l'application : la table sur laquelle le plateau est pose.
 *
 * Tout est peint en CSS — degrades superposes, veinage, lumiere, vignettage.
 * Aucun fichier image n'est charge : rien a telecharger, rien a optimiser,
 * et le rendu reste net a n'importe quelle resolution d'ecran.
 *
 * ---------------------------------------------------------------------------
 * POUR CHANGER DE FOND : modifiez la constante ci-dessous. C'est tout.
 * ---------------------------------------------------------------------------
 */
export type TableTheme = "wood" | "felt" | "slate";

export const TABLE_THEME: TableTheme = "wood";

/** Teinte de base, visible sous toutes les couches. */
const BASE: Record<TableTheme, string> = {
  wood: "bg-[#21120a]",
  felt: "bg-[#123326]",
  slate: "bg-[#080b11]",
};

/** Couche 1 : la matiere brute. */
const MATERIAL: Record<TableTheme, string> = {
  wood: "bg-[linear-gradient(163deg,#7a4a29_0%,#5b341c_26%,#432513_54%,#2d1810_80%,#1d0f08_100%)]",
  felt: "bg-[linear-gradient(163deg,#2a6647_0%,#1e4d35_34%,#163a28_68%,#0e2519_100%)]",
  slate: "bg-[linear-gradient(163deg,#2c3a52_0%,#1c2536_42%,#111725_74%,#080b11_100%)]",
};

/**
 * Couche 2 : la texture.
 *
 * Trois periodes premieres entre elles (2, 9, 34 px) se superposent : le motif
 * ne se repete visiblement qu'au bout de plusieurs centaines de pixels, ce qui
 * evite l'effet « papier peint » d'un degrade repete seul.
 */
const TEXTURE: Record<TableTheme, string> = {
  wood: "bg-[repeating-linear-gradient(91deg,rgba(0,0,0,0.20)_0px,rgba(0,0,0,0)_2px,rgba(255,196,140,0.05)_5px,rgba(0,0,0,0)_9px,rgba(0,0,0,0.13)_14px,rgba(0,0,0,0)_21px,rgba(255,196,140,0.03)_27px,rgba(0,0,0,0)_34px)]",
  felt: "bg-[repeating-linear-gradient(47deg,rgba(0,0,0,0.13)_0px,rgba(0,0,0,0)_2px,rgba(255,255,255,0.035)_4px,rgba(0,0,0,0)_7px)]",
  slate: "bg-[repeating-linear-gradient(0deg,rgba(255,255,255,0.025)_0px,rgba(255,255,255,0)_1px,rgba(0,0,0,0.10)_3px,rgba(0,0,0,0)_6px)]",
};

/** Couche 3 : les joints entre planches. Le bois seul en a besoin. */
const SEAMS: Record<TableTheme, string> = {
  wood: "bg-[repeating-linear-gradient(90deg,rgba(0,0,0,0.55)_0px,rgba(0,0,0,0.55)_2px,rgba(255,190,130,0.05)_3px,transparent_4px,transparent_186px)]",
  felt: "",
  slate: "",
};

/** Couche 4 : la lampe. Elle justifie toutes les ombres portees de la page. */
const LAMP: Record<TableTheme, string> = {
  wood: "bg-[radial-gradient(95%_62%_at_50%_-12%,rgba(255,222,176,0.34)_0%,rgba(255,196,132,0.11)_38%,transparent_72%)]",
  felt: "bg-[radial-gradient(95%_62%_at_50%_-12%,rgba(214,255,232,0.24)_0%,rgba(150,220,180,0.08)_38%,transparent_72%)]",
  slate: "bg-[radial-gradient(95%_62%_at_50%_-12%,rgba(190,214,255,0.22)_0%,rgba(140,170,230,0.07)_38%,transparent_72%)]",
};

/** Couche 5 : assombrissement des bords, pour concentrer le regard au centre. */
const VIGNETTE =
  "bg-[radial-gradient(125%_105%_at_50%_42%,transparent_38%,rgba(0,0,0,0.42)_78%,rgba(0,0,0,0.72)_100%)]";

export function TableBackground() {
  const theme = TABLE_THEME;

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none fixed inset-0 -z-10 ${BASE[theme]}`}
    >
      <div className={`absolute inset-0 ${MATERIAL[theme]}`} />
      <div className={`absolute inset-0 opacity-70 ${TEXTURE[theme]}`} />
      {SEAMS[theme] && <div className={`absolute inset-0 opacity-55 ${SEAMS[theme]}`} />}
      <div className={`absolute inset-0 ${LAMP[theme]}`} />
      <div className={`absolute inset-0 ${VIGNETTE}`} />
    </div>
  );
}
