// Variables d'environnement des commandes (comme Next et prisma.config.ts) : .env.local puis .env.
// Importé en premier : les modules suivants lisent process.env dès leur chargement.

import dotenv from "dotenv";

dotenv.config({ path: [".env.local", ".env"], quiet: true });
