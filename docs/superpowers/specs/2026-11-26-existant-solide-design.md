# Rendre l'existant solide — conception

> 26 novembre 2026 — étape C de l'ordre choisi par Salah : **C (solide) → A (landing qui vend mieux) → B (boutique complète)**.
> Le branchement Flowmerce est en pause. Ce lot ne touche pas `flowmerce-web-app`.

## Intention

Salah veut « une suite pro et facile à manipuler par l'utilisateur ». Avant d'ajouter des sections (A) puis des pages (B), ce qui existe doit tenir en conditions réelles. Une commande ne doit pas faire planter le serveur. Le stock doit rester juste. L'éditeur ne doit pas surprendre. Le vendeur doit pouvoir revenir en arrière.

**Succès.** Aucun des défauts listés ci-dessous ne se reproduit. Chacun a un test qui échouait avant sa correction. Le vendeur sait restaurer une ancienne publication sans aide.

**Non-objectifs**
- Rien de ce qui est prévu en A ou en B :
  - nouvelles sections, thème du site, bouton collant ;
  - plusieurs pages, menu, panier ;
  - assistant de départ (il ira en A, avec les nouveaux modèles).
- Statistiques de visite : elles iront avec le pixel.
- Anti-spam partagé (Redis), déploiement Vercel et DNS : ils relèvent de la mise en ligne.
- Adresses de page réservées (`RESERVED_PAGE_SLUGS`) : aucune page n'a d'adresse saisie tant qu'un site n'a qu'une page. Le point passe en B.

**Anti-objectifs**
- Aucun correctif ne doit rendre l'éditeur plus chargé. Les réglages ajoutés restent rares et à l'endroit où le vendeur les cherche.
- Restaurer une version ne publie jamais rien à l'insu du vendeur.
- Aucun changement ne doit modifier une page publique déjà en ligne sans nouvelle publication. Seule exception : un affichage corrigé qui était faux.

## Contraintes

- Les conventions du dépôt restent valables :
  - port 3100 ;
  - migrations générées par `prisma migrate diff` ;
  - chaque server action passe par `assertDashboardHost`, `auth()` et un contrôle de propriété ;
  - la config Puck partagée n'importe aucun module client ;
  - les vérifications dans le navigateur se font par Playwright avec Edge.
- Next.js 16.4, Puck 0.24, Prisma 7. Lire `node_modules/next/dist/docs/` avant d'écrire du code Next.
- La page publique reste sans code d'éditeur. C'est vérifié par la taille des chunks publics, aujourd'hui 3 chunks et 50 Ko.
- Les tests suivent le TDD : un test qui échoue d'abord, pour chaque défaut.

## Approches

Le lot est une suite de corrections ciblées, plus une fonction. Pour les corrections, il n'y a qu'une manière raisonnable de faire : corriger à la source, avec un test qui reproduit le défaut. Deux points avaient une vraie alternative.

**Option renommée (stock).**
1. *Retenu* — le formulaire produit sait qu'une valeur a été **renommée** sur place, et non supprimée puis recréée. Il l'envoie au serveur, qui garde la même variante. Le stock et les commandes en cours suivent.
2. Écarté — retrouver la variante d'une commande par sa copie d'options. Ça ne marche plus justement après un renommage.

**Versions.**
1. *Retenu* — restaurer remplace le **brouillon** dans l'éditeur, comme une modification ordinaire : on peut l'annuler, elle est enregistrée automatiquement, et le vendeur publie quand il veut.
2. Écarté — restaurer remet directement en ligne. C'est plus rapide, mais une erreur de clic changerait la page vue par les acheteurs.

## Ce qui est construit

### 1. Commandes et catalogue

| # | Défaut aujourd'hui | Comportement attendu |
|---|---|---|
| 1.1 | `wilayaCode` n'est pas borné dans `orderInputSchema` (`lib/orders/intake.ts`). Un nombre énorme dépasse l'entier Postgres et donne une erreur 500. | Code de 1 à 69. Hors bornes, la réponse est 400 avec le champ `wilayaCode` et le message déjà prévu, « Choisissez votre wilaya ». |
| 1.2 | `updateProductForUser` (`lib/products.ts`) rapproche les variantes par la clé de leurs options. Renommer une valeur supprime puis recrée la variante. Les lignes de commande passent à `variantId: null`, puis confirmer ou annuler ignore le stock sans rien dire (`lib/orders/manage.ts`, `continue`). | Voir le détail **1.2** sous le tableau. |
| 1.3 | Formulaires Produits et Livraison : `issues[0].message` affiche les messages zod par défaut, en anglais (« String must contain at least… »). | Chaque erreur de ces formulaires s'affiche en français, sur le champ concerné. Aucun message zod brut n'atteint l'écran. |
| 1.4 | Export CSV : la date est en UTC (`toISOString`, `lib/orders/status.ts`), et le nom du fichier aussi. L'export s'arrête sans prévenir à 5 000 lignes. | Date et nom du fichier à l'heure d'Algérie (`Africa/Algiers`). Toutes les commandes filtrées sont exportées, lues par lots pour ne pas tout charger d'un coup. |
| 1.5 | Deux blocs « Formulaire de commande » sur une page ont les mêmes `id` (`commande-name`, …). Les étiquettes et les messages d'erreur se mélangent. | Identifiants uniques par formulaire (`useId`). Deux formulaires sur une page fonctionnent chacun de leur côté, au clavier comme au lecteur d'écran. |
| 1.6 | La mémoire des hôtes inconnus n'a pas de limite. `unstable_cache` garde une entrée par hôte visité, y compris les `null` (`lib/tenant.ts`). | Le nombre d'hôtes inconnus gardés en mémoire est plafonné. Un hôte inconnu revisité reste peu coûteux. Un site créé après une visite devient visible en 5 minutes au plus, comme aujourd'hui. |
| 1.7 | `POST /api/orders` n'a pas de test de route : réponses HTTP, corps trop gros, mauvais type de contenu. | Tests de la route : 201, rejeu idempotent, 400 avec le champ en erreur, 404 produit inconnu, 413 corps trop gros, 415 mauvais type de contenu, 429 trop de commandes. |

**1.2 — Renommer une option, en détail** *(précisé après la relecture ; ce sont des choix de conception à confirmer)*

- **Ce qui compte comme un renommage.** Le formulaire produit donne une identité stable à chaque option (« Taille ») et à chaque valeur (« 39 »). Modifier le texte de l'une ou de l'autre est un renommage, même si le vendeur ajoute ou supprime d'autres valeurs dans le même enregistrement. Exemples :
  - « Taille » devenu « Pointure » ;
  - « Rouge » devenu « Bordeaux ».
- **Ce que garde un renommage.** Les variantes concernées gardent leur identifiant et leur stock. Les commandes qui les référencent restent rattachées.
- **Valeurs supprimées et ajoutées.** Supprimer une valeur supprime ses variantes, comme aujourd'hui. Ajouter une valeur crée ses variantes.
- **Copie dans les commandes.** Les lignes de commande gardent leur copie des options (`OrderItem.options`) **telle qu'au moment de la commande**. C'est ce que le client a choisi. Un renommage ne réécrit aucune commande.
- **Confirmer sans variante.** Si une commande a une ligne dont la variante a été supprimée, la confirmation est refusée avec ce message : « Cette option n'existe plus dans le produit : annulez la commande ou recréez l'option ». Ce lot ne construit **pas** de modification de commande.
- **Annuler ou retourner sans variante.** Annuler ou marquer en retour une commande confirmée dont la variante a été supprimée reste possible. Le stock ne peut pas être rendu. L'historique de la commande note « Stock non remis : option supprimée », et le vendeur voit ce même avertissement.

### 2. Éditeur

| # | Défaut aujourd'hui | Comportement attendu |
|---|---|---|
| 2.1 | Un bouton étiré sur toute la largeur (Hero aligné en « étirer ») est traité comme un bouton « automatique » par les poignées et par le panneau. | Le panneau et les poignées affichent la vraie largeur du bouton. Tirer une poignée sur un bouton étiré part de sa largeur visible. |
| 2.2 | Un bouton réglé en % peut devenir illisible sur téléphone. | Largeur minimale qui garde le texte lisible. Le bouton ne descend jamais sous la taille de son texte et de ses marges. |
| 2.3 | Les poignées d'une image pleine largeur sortent de l'aperçu. | Les poignées restent visibles et saisissables dans l'aperçu, quelle que soit la largeur de l'image. |
| 2.4 | La photo de la fiche produit n'a pas l'action « Proportions » (cadre). | Même action « Proportions » que les autres images, dans la barre d'outils et dans le panneau. |
| 2.5 | Une fenêtre ouverte (couleur, lien…) ne se ferme pas sur un clic hors de l'aperçu (colonne, barre du haut). | Un clic n'importe où hors de la fenêtre la ferme, comme Échap. |
| 2.6 | Une fenêtre qui grandit (liste qui s'ouvre) déborde de l'écran. | La fenêtre se replace pour rester entière à l'écran. |
| 2.7 | Glisser dans le sélecteur de couleur crée une étape d'annulation par position. | Un glissement entier ne fait qu'une étape d'annulation. |
| 2.8 | Après « Publier », la sauvegarde automatique peut réenregistrer ou afficher « non enregistré » alors que tout l'est. | Après une publication réussie, l'état affiché est « Enregistré » et aucun enregistrement inutile ne part. |
| 2.9 | Appliquer un modèle à une page sans pied de page garde le nom de la boutique d'exemple. | Le nom de la boutique du vendeur remplace celui du modèle partout où le modèle l'affiche. |
| 2.10 | L'échec de la suppression d'un modèle personnel ne montre rien. | Message d'erreur visible. Le modèle reste dans la liste. |
| 2.11 | « Créer un site » montre la case de l'accord IA décochée à un vendeur qui a déjà accepté. | La case reflète l'accord déjà donné. La décocher retire l'accord, comme dans l'éditeur. |
| 2.12 | L'aperçu téléphone fait 390 px de large. | 360 px, la largeur des téléphones Android les plus courants chez la cible. |
| 2.13 | Un lien de plus de 500 caractères est refusé sans explication. | Message « Lien trop long » dans la fenêtre du lien. |

Les nettoyages internes relevés par les relectures n'ont pas d'effet visible. Ils sont laissés au jugement du constructeur, s'ils touchent un fichier déjà modifié par ce lot : classes inutilisées, couplage de `textMenuOf`, commentaire inexact sur la limite des 20 modèles, liste des modèles qui charge leur contenu complet.

### 3. Versions — revenir à une publication

**Ce que voit le vendeur**
- Un bouton « Versions » dans la barre du haut de l'éditeur, près de « Réglages de la page ».
- Il ouvre une fenêtre avec la liste des publications, la plus récente en premier :

```
Versions publiées                                   ✕
─────────────────────────────────────────────────────
● En ligne    aujourd'hui à 14:32                    
              hier à 18:05                [Restaurer]
              lundi 23 novembre à 10:12   [Restaurer]
…
La restauration remplace votre brouillon. Rien n'est
publié tant que vous ne cliquez pas sur « Publier ».
```

- « Restaurer » demande une confirmation, puis remplace le brouillon dans l'éditeur. Ctrl+Z annule la restauration. La sauvegarde automatique l'enregistre comme une modification.
- La version en ligne est marquée « En ligne » et n'a pas de bouton.
- Une page publiée sans ligne `PageVersion` (pages des données de départ, `prisma/seed.ts`) montre sa version en ligne, lue dans `Page.published`, avec la mention « En ligne ».
- Dates à l'heure d'Algérie, en français.

**Règles**
- Les 30 dernières publications d'une page sont listées. Les plus anciennes restent en base.
- Une version restaurée est **revalidée** par les schémas des blocs avant d'arriver dans l'éditeur. Une version devenue invalide après une évolution des blocs est montrée sans bouton, avec « Version trop ancienne pour être restaurée ».
- Le contrôle de propriété est celui des autres actions de page. La version d'une page d'un autre vendeur répond comme absente.
- Restaurer ne change ni le titre de l'onglet, ni le produit de la page, s'ils ont changé depuis. Ils font partie de la page, pas de son design. Le reste du contenu publié est repris tel quel.

## Laissé au constructeur

- Le découpage en tâches et l'ordre. Les corrections de commandes sont indépendantes de l'éditeur.
- La valeur du plafond des hôtes inconnus et sa structure, dans le respect de 1.6.
- La taille des lots de l'export CSV.
- La manière dont le formulaire produit transmet un renommage (identifiant stable par valeur, ou correspondance ancienne → nouvelle), dans le respect de 1.2.
- La largeur minimale exacte d'un bouton (2.2), tant que le texte reste lisible à 360 px.

## Vérification

- Chaque ligne des tableaux 1 et 2 a un test (unitaire, d'intégration ou de route) qui échoue avant la correction.
- Les points visibles seulement dans l'aperçu (2.3, 2.5, 2.6, 2.12 et les versions) sont aussi vérifiés dans Edge par Playwright.
- Suites complètes, `tsc`, lint et build au vert. La page publique ne charge toujours aucun code d'éditeur.
