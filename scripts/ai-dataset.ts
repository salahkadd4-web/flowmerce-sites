/* eslint-disable no-console -- commande en ligne : ses résultats sont écrits sur la sortie standard. */
// scripts/ai-dataset.ts — commande de l'équipe Flowmerce pour le dataset IA.
// Voir docs/ai-dataset.md. Hors des boutiques : à lancer à la main ou par une tâche
// planifiée, jamais depuis une page.
//
//   npm run ai:dataset -- status
//   npm run ai:dataset -- collect
//   npm run ai:dataset -- build <nom-du-dataset>
//   npm run ai:dataset -- export <versionId> <demandé-par>
//   npm run ai:dataset -- process [dossier]        (défaut : ./ai-exports)

import "./load-env";
import { buildDatasetVersion, collectCandidates, datasetStatus, processExports, requestExport } from "../lib/ai/dataset";
import { prisma } from "../lib/prisma";

async function main() {
  const [command, ...args] = process.argv.slice(2);
  switch (command) {
    case "status":
      console.log(JSON.stringify(await datasetStatus(), null, 2));
      break;
    case "collect":
      console.log(JSON.stringify(await collectCandidates()));
      break;
    case "build":
      if (!args[0]) throw new Error("Nom du dataset manquant : build <nom>");
      console.log(JSON.stringify(await buildDatasetVersion(args[0])));
      break;
    case "export":
      if (!args[0] || !args[1]) throw new Error("Usage : export <versionId> <demandé-par>");
      console.log(JSON.stringify(await requestExport(args[0], args[1])));
      break;
    case "process":
      console.log(JSON.stringify(await processExports(args[0] ?? "ai-exports")));
      break;
    default:
      console.log("Commandes : status | collect | build <nom> | export <versionId> <demandé-par> | process [dossier]");
      process.exitCode = 1;
  }
}

main()
  .catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
