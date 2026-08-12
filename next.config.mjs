/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Le jeu est 100 % client : aucune route serveur n'est utilisee.
  // Decommentez la ligne suivante pour produire un site statique (dossier `out/`)
  // deployable sur n'importe quel hebergeur de fichiers.
  // output: "export",
};

export default nextConfig;
