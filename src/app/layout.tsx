import type { Metadata, Viewport } from "next";

import { TableBackground } from "@/components/TableBackground";

import "./tailwind.css";

export const metadata: Metadata = {
  title: "Ludo",
  description: "Jeu de Ludo aux regles classiques, jouable a 2, 3 ou 4.",
};

export const viewport: Viewport = {
  themeColor: "#21120a",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr">
      <body className="bg-table-950 font-sans text-ink antialiased">
        <TableBackground />

        {/*
          `h-dvh` fixe une hauteur definie au conteneur : c'est elle qui permet
          au plateau, plus bas, de se dimensionner par la hauteur disponible.
          `overflow-y-auto` reste la soupape de securite sur un ecran tres bas.
        */}
        <main className="mx-auto flex h-dvh w-full max-w-6xl flex-col overflow-y-auto px-3 py-3 sm:px-5 sm:py-4">
          {children}
        </main>
      </body>
    </html>
  );
}
