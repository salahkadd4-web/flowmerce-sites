# Plateforme : 100 modèles, boutique complète, consentement IA — audit et plan

Mission reçue le 2026-11-28 (texte collé par Salah) : faire de Flowmerce Sites un
constructeur de landing pages et de boutiques, avec 50 + 50 modèles, des modèles
personnels, un consentement IA **par modèle** et une architecture de dataset prête
pour un futur générateur. Consigne : planifier puis implémenter sans attendre.

## 1. Architecture existante (audit)

- **Pile :** Next.js 16 (App Router, server actions, `unstable_cache` + `updateTag`),
  React 19, Puck 0.24, Prisma 7 + Postgres, zod, Tailwind 4, vitest (unitaire et intégration),
  vérifications navigateur avec playwright-core et Chrome.
- **Multi-tenant :** un `Tenant` par vendeur ; chaque lecture et écriture passe par
  `tenant.ownerUserId` (lib/products, lib/pages, lib/site-pages, lib/shipping…). Les
  sites publics sont résolus par l'hôte (`proxy.ts` → `/s/[host]/…`, `getSiteByHost`
  en cache). Les actions vendeur vérifient `assertDashboardHost` + `auth()`.
- **Pages :** JSON Puck validé bloc par bloc (`lib/page-content.ts`, `blocks/schemas.ts`),
  brouillon, autosauvegarde, publication, `PageVersion` + fenêtre « Versions ».
- **Blocs (18) :** En-tête, Bannière, Fiche produit, Catalogue, Texte, Image, Avantages,
  Avis, FAQ, Offre limitée, Guide des tailles, Formulaire de commande, Pied de page,
  plus les blocs internes Ajouter au panier et Panier. Thème de page (couleur, coins),
  polices, bouton collé, arabe RTL.
- **Catalogue :** `Product` (prix, prix barré, photos, deux axes d'options), `Variant`
  (stock), `ShippingRate` (69 wilayas, domicile/bureau). Pas de catégories.
- **Commandes COD :** `lib/orders/intake.ts` (un produit ou un panier de 20 lignes,
  prix et stock relus, idempotence, champ piège, limites IP et téléphone),
  gestion des statuts et du stock (`lib/orders/manage.ts`), export CSV.
- **Boutique :** pages du site, menu, catalogue, `/produit/<id>`, panier dans le
  navigateur, `/panier` avec commande, `/merci`.
- **Modèles :** 7 modèles Flowmerce (`templates/*.json` + version arabe), modèles
  personnels (`CustomTemplate`, 20 par vendeur), fenêtre « Modèles » de l'éditeur.
- **Consentement IA actuel :** une case **globale** par vendeur
  (`Tenant.aiTrainingConsent`), sans version du texte ni historique — contraire à la
  nouvelle exigence (consentement par modèle, tracé).

## 2. Ce qui est réutilisé tel quel

Éditeur Puck et ses blocs, brouillon, autosauvegarde, publication et versions, pages
du site, panier et commandes (un seul système de commande), livraison, assistant de
création, « Prêt à vendre », rendu public et cache, arabe.

## 3. Ce qui manque, et ce que je construis

| Besoin | Construction |
|---|---|
| Catégories et sous-catégories | modèle `Category` (par tenant, parent facultatif), lien produits ↔ catégories, écran Catégories, choix dans la fiche produit |
| Catalogue, recherche, filtres, tri, pagination | page publique `/catalogue` (`?q=&categorie=&tri=&page=`), `/categorie/<slug>` |
| Produits similaires et recommandés | sur la page produit : même catégorie, puis les plus récents |
| Stock vérifié avant validation, prix à jour dans le panier | route `POST /api/cart` qui relit prix et disponibilité des lignes |
| Pages FAQ, confidentialité, CGV, retours | nouveaux types de page, créés avec une boutique |
| SEO | métadonnées et Open Graph, `sitemap.xml` et `robots.txt` par site, données structurées Product |
| 100 modèles distincts | bibliothèque générée : 22 secteurs × compositions (mises en page) distinctes ; contenu, palette, polices et produits de démonstration propres au secteur |
| Galerie de modèles | écran `/modeles` : type, secteur, recherche, cartes, aperçu ordinateur / tablette / mobile, navigation de démonstration |
| Données de démonstration | produits de démonstration **dans la bibliothèque**, utilisés seulement par l'aperçu ; jamais copiés dans le catalogue du vendeur |
| Modèles personnels complets | description, type (landing / boutique), modifier, dupliquer, aperçu, réutiliser |
| Consentement IA par modèle | `TemplateConsent` + `TemplateConsentEvent` (historique), texte versionné, case décochée par défaut, écran « Données et IA » |
| Dataset IA | tables séparées `AiTraining*`, collecte contrôlée par le consentement, nettoyage, classification, versions, exports tracés, journal d'audit ; commande `npm run ai:dataset` |

## 4. Base de données (migration additive, rien de supprimé)

- `Category` (tenantId, parentId?, name, slug unique par tenant, position) ; relation
  plusieurs-à-plusieurs `Product ↔ Category`.
- `CustomTemplate` : + `description`, `siteType`, `updatedAt`.
- `TemplateConsent` (une ligne par modèle : granted, grantedAt, withdrawnAt,
  textVersion, purpose) et `TemplateConsentEvent` (chaque accord et chaque retrait).
- `AiTrainingCandidate` (copie **nettoyée** d'un modèle, empreinte, métadonnées,
  version du consentement, statut), `AiTrainingDataset`, `AiTrainingDatasetVersion`,
  `AiTrainingDatasetItem`, `AiTrainingExport` (statut QUEUED → DONE, pour un
  traitement asynchrone), `AiTrainingAuditLog`. Aucune clé étrangère vers les tables
  opérationnelles hors identifiants : supprimer un modèle ne casse pas l'audit.
- `Tenant.aiTrainingConsent` **reste** (aucune suppression), mais ne vaut plus
  consentement pour le dataset ; il n'est plus proposé à la création d'un site.

## 5. Choix que je fais (à corriger si besoin)

1. **Modèles générés, pas 100 fichiers écrits à la main :** chaque modèle = secteur
   (textes, palette, polices, photos, produits de démo) × composition (ordre et choix
   des sections, variantes visuelles). Une composition n'est jamais réutilisée dans un
   même secteur ; un test le vérifie. Tous passent par la validation des blocs.
2. **Photos :** les 10 photos actuelles (Pexels, licence libre) couvrent 5 secteurs.
   Pour les autres, les modèles utilisent des fonds de couleur et des dégradés tant
   que des photos libres de droits n'ont pas été choisies et vérifiées (sans logo).
   Je ne télécharge pas en masse des photos que je ne peux pas vérifier une à une.
3. **Transporteurs :** non branchés (aucun transporteur disponible) ; le mode domicile /
   bureau reste.
4. **Paiement :** COD seulement.
5. **Exports du dataset :** produits par une commande pour l'équipe Flowmerce (pas
   d'écran d'administration dans cette application) ; un export en attente est traité
   par la même commande, de façon asynchrone.
6. **Retrait du consentement :** le modèle est exclu des collectes et des versions
   futures ; les exports déjà produits sont marqués « contient des éléments retirés »
   et doivent être régénérés avant tout nouvel entraînement. Aucune promesse de
   suppression dans un modèle déjà entraîné (texte du consentement le dit).

## 6. Risques de régression

Formulaire de commande et panier (un seul système), validation des pages (nouveaux
blocs ou réglages), cache des sites, garde « aucun code de l'éditeur chez l'acheteur »,
modèles existants (identifiants conservés), migration sur une base remplie.

## 7. Étapes

1. Base : migration (catégories, consentements, dataset, modèles personnels).
2. Boutique : catégories (vendeur + public), catalogue avec recherche/filtres/tri/
   pagination, produits similaires, vérification du panier, pages légales, SEO.
3. Bibliothèque de 100 modèles, produits de démonstration, galerie et aperçu.
4. Modèles personnels complets et consentement par modèle, écran « Données et IA ».
5. Dataset IA : collecte, nettoyage, classification, versions, exports, audit.
6. Qualité : tests, build, vérifications navigateur, rapport.
