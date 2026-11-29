import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  // En développement, `next dev` affiche par défaut chaque appel d'action
  // serveur avec ses arguments, donc les mots de passe tapés en clair (vu
  // lors de la story 5.4). On coupe cet affichage.
  logging: {
    serverFunctions: false,
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
