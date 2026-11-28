# Dataset IA de Flowmerce Sites

Préparation des données du futur générateur de landing pages et de boutiques. Le
modèle d'IA lui-même n'existe pas encore : ce document décrit ce qui le prépare.

## Principes

1. **Une case dans le formulaire de création du site**, décochée par défaut :
   « Utiliser ce modèle pour entraîner le modèle d'IA de Flowmerce ». Seules les pages
   des sites dont le vendeur a coché la case peuvent entrer dans le dataset. Utiliser la
   plateforme ne vaut jamais consentement. L'accord se retire depuis la carte du site
   dans « Mes sites ». (Décision de Salah du 2026-11-28 : ni écran dédié, ni
   consentement par modèle personnel ; les tables `TemplateConsent*` et l'ancien accord
   global `Tenant.aiTrainingConsent` restent en base mais ne comptent pas.)
2. **Traçabilité.** `SiteConsent` garde l'état actuel (date d'accord, de retrait,
   version du texte, finalité, modèle de départ) ; `SiteConsentEvent` garde chaque
   accord et chaque retrait ; `AiTrainingAuditLog` garde chaque collecte, version,
   export et exclusion, et la façon dont la case était présentée.
3. **Séparation.** Les tables `AiTraining*` ne référencent les tables des boutiques que
   par identifiants recopiés. Aucune page publique ni l'éditeur n'y touchent ; les
   traitements sont lancés à part (commande ci-dessous), donc ne ralentissent pas les
   boutiques.
4. **Données minimales.** Une copie (`AiTrainingCandidate.snapshot`) garde la structure,
   les sections, leur ordre, les réglages de design (couleurs, polices, coins,
   espacements) et les textes commerciaux. Elle retire : identifiants, produit de la
   page, photos (remplacées par leurs dimensions), nom de la boutique, coordonnées,
   réseaux, liens externes, avis de clients (noms, villes, textes), sélection de
   produits ; et remplace partout le nom de la boutique, les prénoms et villes des avis,
   emails, téléphones et liens (`lib/ai/sanitize.ts`). Un dernier contrôle refuse une
   copie où resterait un email, un téléphone ou une photo du vendeur
   (`personalDataFindings`). Aucune commande, aucun client, aucun produit réel, aucune
   clé, aucun identifiant de connexion n'est lu.
5. **Pas de code exécutable.** Un exemple est une configuration Puck que l'application
   valide (`validatePageContent`) ; le futur générateur devra produire le même format,
   revalidé avant tout affichage.

## Cycle

| Étape | Commande | Ce qui se passe |
|---|---|---|
| Collecte | `npm run ai:dataset -- collect` | Une copie nettoyée et classée par page d'un site autorisé et par version de contenu (empreinte SHA-256, version publiée sinon brouillon). Les copies d'un site qui n'est plus autorisé sont exclues. |
| Version | `npm run ai:dataset -- build sites-2026` | Nouvelle version figée : la dernière copie de chaque page d'un site **encore** autorisé. |
| Demande d'export | `npm run ai:dataset -- export <versionId> <qui>` | Refusée si la version est « à régénérer ». Statut `QUEUED`. |
| Traitement | `npm run ai:dataset -- process ./ai-exports` | Consentement revérifié ligne par ligne, fichier JSONL écrit, statut `DONE` (ou `FAILED`). Peut tourner dans une tâche planifiée. |
| État | `npm run ai:dataset -- status` | Copies, versions et exports récents. |

Format d'une ligne JSONL (`EXAMPLE_FORMAT_VERSION = 1`) :
`{ formatVersion, exampleId, provenance: { source (pseudonyme), contentHash, consentTextVersion, collectedAt }, metadata, page }`.
`metadata` (`lib/ai/classify.ts`) : type de site, secteur, langue, objectif, structure,
composants, style (polices, couleur, coins, ton), complexité, nombre de sections.

## Retrait du consentement et suppression d'une page

- Le site est exclu **immédiatement** de toute collecte : ses copies passent en
  `EXCLUDED` (raison `consent-withdrawn`, ou `page-deleted` pour une page supprimée).
- Les versions qui contenaient ses pages sont marquées `stale` : on ne peut plus en demander
  d'export ; il faut construire une nouvelle version (qui ne le contient plus).
- Un export déjà demandé mais non traité échoue au traitement.
- **Exports déjà produits :** leur emplacement est dans `AiTrainingExport.location` ; ils
  doivent être supprimés ou régénérés à partir d'une nouvelle version avant tout nouvel
  entraînement. Un modèle d'IA **déjà entraîné** ne peut pas « oublier » un exemple :
  l'exemple n'est simplement plus utilisé pour les entraînements suivants. Le texte du
  consentement le dit au vendeur.

## Droits sur les contenus

Le consentement du vendeur ne couvre que ce qui lui appartient. Les photos ne sont jamais
reprises ; les textes le sont après nettoyage. Avant tout entraînement, prévoir une revue humaine
d'un échantillon de chaque version.

## Reste à faire avant un premier entraînement

Écran d'administration des versions et des exports (aujourd'hui en ligne de commande),
stockage chiffré des exports hors du serveur des boutiques, revue juridique du texte du
consentement et de la politique de retrait, revue humaine d'échantillons.
