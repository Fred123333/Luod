import coreWebVitals from "eslint-config-next/core-web-vitals";
import typescript from "eslint-config-next/typescript";

/**
 * Configuration plate native d'ESLint 9.
 * On importe directement les presets de `eslint-config-next` : le pont
 * `FlatCompat` de l'ancien format n'est plus necessaire et casse sur les
 * versions recentes.
 */
const eslintConfig = [
  { ignores: [".next/**", "out/**", "node_modules/**", "next-env.d.ts"] },
  ...coreWebVitals,
  ...typescript,
];

export default eslintConfig;
