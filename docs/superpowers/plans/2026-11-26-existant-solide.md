# Rendre l'existant solide — plan de réalisation

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** corriger les défauts connus des commandes, du catalogue et de l'éditeur, et permettre au vendeur de restaurer une ancienne publication.

**Architecture:** chaque défaut est corrigé à sa source.
- La logique pure va dans `lib/` ou dans `blocks/editor/`, avec des tests unitaires.
- Les comportements liés à la base ont des tests d'intégration (`*.int.test.ts`).
- Ce qui ne se voit que dans l'aperçu Puck est aussi vérifié dans Edge, par Playwright.
- Les versions s'appuient sur la table `PageVersion`, qui existe déjà. Aucune migration n'est nécessaire.

**Tech Stack:**
- Next.js 16.4 (App Router, server actions), React 19, Puck `@puckeditor/core` 0.24 ;
- Prisma 7 + Postgres, zod 3 ;
- vitest pour les tests, playwright-core avec Edge pour le navigateur.

**Spec:** `docs/superpowers/specs/2026-11-26-existant-solide-design.md`

## Global Constraints

- Branche : `feat/existant-solide`. Ne rien pousser : Salah pousse lui-même. Chaque commit finit par `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
- Ne pas modifier `../flowmerce-web-app`.
- Chaque server action : `currentUserId()` (`assertDashboardHost` + `auth`), contrôle de propriété, identifiants vérifiés `typeof === "string"`.
- `blocks/puck.config.ts` n'importe aucun module `"use client"`. La garde est `blocks/server-graph.test.ts`.
- La page publique ne charge aucun code d'éditeur. Les chunks publics restent à 3 et environ 50 Ko au build.
- Textes visibles en français, sur le ton actuel de l'éditeur : phrases courtes, sans jargon.
- Dates à l'heure d'Algérie : `timeZone: "Africa/Algiers"`.
- Lire le guide concerné dans `node_modules/next/dist/docs/` avant d'écrire du code Next (route, server action).
- Commandes de test :
  - unitaires : `npm test` ;
  - intégration : `npm run test:int`, avec Postgres de test sur le port 5434 ;
  - types : `npm run typecheck` ;
  - lint : `npm run lint`.
- Fichiers en CRLF : faire les remplacements sur plusieurs lignes avec l'outil Edit, pas par script.

## Review Focus

1. **Annuler une commande confirmée après un renommage d'option.** Le stock doit revenir à la variante renommée, pas être perdu. Test : tâche 2, `rend le stock à la variante renommée`.
2. **Versions d'une page d'un autre vendeur.** Elles doivent répondre comme une page absente. Test : tâche 14, `ne liste pas les versions d'un autre vendeur`.
3. **Version publiée avant une évolution des blocs, aujourd'hui invalide.** Elle doit être listée, sans pouvoir être restaurée. Test : tâche 14, `marque non restaurable une version invalide`.
4. **Export CSV de plus d'un lot.** Toutes les lignes, une seule en-tête, du plus récent au plus ancien. Test : tâche 5, `exporte toutes les commandes sur plusieurs lots`.
5. **Bouton étiré et flèches du clavier.** Une flèche vers la gauche doit passer de « toute la largeur » à 90 %, et non sauter à 50 %. Test : tâche 8, `stepValue d'un bouton étiré part de 100`.

---

### Task 1: Wilaya bornée et tests de la route des commandes (spec 1.1, 1.7)

**Files:**
- Modify: `lib/orders/intake.ts:34` (`wilayaCode`)
- Modify: `app/api/orders/route.ts` (415 pour un mauvais type de contenu)
- Modify: `lib/orders/http.ts` (distinguer le type de contenu de l'origine)
- Test: `lib/orders/intake.int.test.ts`, `app/api/orders/route.int.test.ts` (nouveau), `lib/orders/http.test.ts`

**Interfaces:**
- Produces: `checkOrderRequest(headers): { status: 403 | 415; error: string } | null`. Elle remplace le retour `string | null`.

- [ ] **Step 1: Write the failing tests**

Dans `intake.int.test.ts` :

```ts
it("refuse une wilaya hors du référentiel sans erreur serveur", async () => {
  for (const wilayaCode of [0, 70, 2_147_483_648]) {
    const result = await createOrder(ctx(), body({ wilayaCode }));
    expect(result).toEqual({ ok: false, status: 400, field: "wilayaCode", error: "Choisissez votre wilaya" });
  }
});
```

Dans `http.test.ts` :
- `checkOrderRequest({ contentType: "text/plain", ... })` donne `{ status: 415, error: "Format de requête non pris en charge" }` ;
- une origine absente ou différente donne `status: 403`.

`route.int.test.ts` appelle `POST(new Request("http://boutique.localhost:3100/api/orders", { method: "POST", headers, body }))` avec les en-têtes `host: boutique.localhost:3100` et `origin: http://boutique.localhost:3100`. Il reprend le décor de `intake.int.test.ts` : site, produit, livraison. Cas :

| Test | Attendu |
|---|---|
| `crée la commande` | 200, `{ reference }` |
| `rejoue la même clé d'idempotence` | 200, même `reference` |
| `renvoie le champ en erreur` | 400, `{ field: "phone" }` |
| `produit inconnu` | 404 |
| `corps trop gros` | 413 pour 10 001 octets |
| `mauvais type de contenu` | 415 |
| `hôte vendeur` | 404 avec `host` = `env.DASHBOARD_HOST` |
| `trop de commandes` | 429 à la 4ᵉ commande du même téléphone dans l'heure (`PHONE_LIMIT.count` = 3) |

- [ ] **Step 2: Run to verify they fail**

Run: `npm run test:int -- lib/orders app/api/orders` et `npm test -- lib/orders/http`
Expected: FAIL. La wilaya 2 147 483 648 lève une erreur Prisma, et le type de contenu renvoie 403 au lieu de 415.

- [ ] **Step 3: Implement**

- `wilayaCode: z.number().int().min(1).max(69)`.
- `checkOrderRequest` renvoie l'objet `{ status, error }`. La route répond `NextResponse.json({ error }, { status })`.

- [ ] **Step 4: Run to verify they pass**

Run: les mêmes commandes. Expected: PASS.

- [ ] **Step 5: Commit**

`git commit -m "fix(orders): wilaya bornée, 415 sur mauvais format, tests de la route"`

---

### Task 2: Renommer une option garde ses variantes (serveur, spec 1.2)

**Files:**
- Modify: `lib/product-input.ts` (schéma `renames`, `applyRenames`)
- Modify: `lib/products.ts:52-83` (`updateProductForUser`)
- Modify: `lib/orders/manage.ts:118-165` (`changeOrderStatus`)
- Test: `lib/product-input.test.ts`, `lib/products.int.test.ts`, `lib/orders/manage.int.test.ts`

**Interfaces:**
- Produces (`lib/product-input.ts`) :
  ```ts
  export type OptionRename = { from: string; to: string; values: Record<string, string> }; // nom d'origine → nouveau ; valeurs d'origine → nouvelles (seulement celles qui changent)
  export function applyRenames(options: Record<string, string>, renames: OptionRename[]): Record<string, string>;
  ```
  `productInputSchema` gagne `renames: z.array(...).max(2).optional()`. Chaque chaîne fait au plus 30 caractères.
- Produces (`lib/orders/manage.ts`) : le résultat de réussite de `changeOrderStatus` gagne `warning?: string`.

- [ ] **Step 1: Write the failing tests**

`product-input.test.ts` :
- `applyRenames({ Taille: "39", Couleur: "Rouge" }, [{ from: "Taille", to: "Pointure", values: {} }, { from: "Couleur", to: "Couleur", values: { Rouge: "Bordeaux" } }])` donne `{ Pointure: "39", Couleur: "Bordeaux" }` ;
- sans renommage, les options sont renvoyées telles quelles.

`products.int.test.ts` :
- `garde la variante quand une valeur est renommée` : produit avec Couleur `[Rouge, Bleu]`, stock Rouge = 7. On enregistre `[Bordeaux, Bleu, Vert]` avec `renames: [{ from: "Couleur", to: "Couleur", values: { Rouge: "Bordeaux" } }]`. Résultat : la variante Bordeaux a le même `id` que l'ancienne Rouge et un stock de 7, et une variante Vert est créée.
- `garde les variantes quand l'option est renommée` : Taille → Pointure. Mêmes identifiants, mêmes stocks.
- `supprime la variante d'une valeur retirée` : même comportement qu'aujourd'hui.

`manage.int.test.ts` :
- `refuse de confirmer une commande dont l'option a été supprimée`. Expected : `{ ok: false, error: "Cette option n'existe plus dans le produit : annulez la commande ou recréez l'option" }`, et le statut reste `NEW`.
- `annule une commande confirmée dont l'option a été supprimée`. Expected : `ok: true` avec `warning: "Stock non remis : option supprimée"`, et la note de l'événement d'historique contient ce même texte.
- `rend le stock à la variante renommée` (Review Focus 1) : on confirme (stock 7 → 6), on renomme Rouge → Bordeaux, on annule. Le stock de Bordeaux revient à 7.

- [ ] **Step 2: Run to verify they fail**

Run: `npm test -- lib/product-input` et `npm run test:int -- lib/products lib/orders/manage`
Expected: FAIL. `applyRenames` n'existe pas, les variantes sont recréées et la confirmation passe.

- [ ] **Step 3: Implement**

- `updateProductForUser` construit `current` avec la clé `variantKey(applyRenames(v.options, data.renames ?? []))`. Une variante retrouvée par renommage reçoit `options` (le nouveau libellé) en plus du stock. `stocksLoaded` reste indexé par l'**ancienne** clé : le formulaire l'envoie tel qu'il l'a chargé.
- `changeOrderStatus` :
  - une ligne sans `variantId`, quand `to === "CONFIRMED"`, lève `StatusChangeError` avec le message exact ci-dessus ;
  - pour une ligne sans variante quand on rend le stock, le message d'avertissement s'ajoute à la note de l'événement : `note` du vendeur, puis `" — "`, puis l'avertissement. Il est aussi renvoyé dans `warning`.

- [ ] **Step 4: Run to verify they pass** — les mêmes commandes. Expected: PASS.

- [ ] **Step 5: Commit**

`git commit -m "fix(products): renommer une option garde ses variantes et leur stock"`

---

### Task 3: Formulaire produit — une valeur par case, renommages envoyés (spec 1.2)

**Files:**
- Modify: `app/(vendor)/(dashboard)/produits/ProductForm.tsx` (options : lignes 33, 42, 120-139 ; stocks : 34, 60, 147)
- Create: `app/(vendor)/(dashboard)/produits/option-editor.ts` (état pur des options)
- Modify: la page de détail d'une commande, `app/(vendor)/(dashboard)/commandes/[id]/` (`StatusActions`), pour afficher `warning`
- Test: `app/(vendor)/(dashboard)/produits/option-editor.test.ts`

**Interfaces:**
- Consumes: `OptionRename`, `variantKey` (tâche 2).
- Produces (`option-editor.ts`) :
  ```ts
  export type EditableValue = { key: string; from: string | null; text: string };        // key stable (crypto.randomUUID), from = valeur chargée ou null si ajoutée
  export type EditableAxis = { key: string; from: string | null; name: string; values: EditableValue[] };
  export function axesFromInitial(axes: { name: string; values: string[] }[]): EditableAxis[];
  export function toSubmit(axes: EditableAxis[]): { optionAxes: { name: string; values: string[] }[]; renames: OptionRename[] };
  export function renameStockKeys(stocks: Record<string, string>, before: EditableAxis[], after: EditableAxis[]): Record<string, string>; // stocks saisis suivent un renommage
  ```

- [ ] **Step 1: Write the failing tests**

`option-editor.test.ts` :
- `toSubmit` d'un axe chargé « Couleur » [Rouge, Bleu], où Rouge est retapé « Bordeaux » et « Vert » ajouté. Il donne `optionAxes: [{ name: "Couleur", values: ["Bordeaux", "Bleu", "Vert"] }]` et `renames: [{ from: "Couleur", to: "Couleur", values: { Rouge: "Bordeaux" } }]`.
- Un axe nouveau (`from: null`) n'apparaît pas dans `renames`.
- Les valeurs vides sont ignorées et les doublons retirés, comme `parseOptionValues` aujourd'hui.
- `renameStockKeys({ "Couleur=Rouge": "7" }, avant, après)` donne `{ "Couleur=Bordeaux": "7" }`.

- [ ] **Step 2: Run** — `npm test -- produits/option-editor`. Expected: FAIL (module absent).

- [ ] **Step 3: Implement**

- `option-editor.ts` avec les fonctions ci-dessus.
- Dans `ProductForm` :
  - la case « 38, 39, 40 » devient une liste de valeurs. Chaque valeur a sa case et un bouton « Retirer », avec l'`aria-label` « Retirer la valeur X ».
  - Une dernière case vide sert à « Ajouter une valeur ». Taper une virgule ou Entrée y crée la valeur, et coller « 38, 39, 40 » crée trois valeurs.
  - Les stocks saisis suivent un renommage grâce à `renameStockKeys`.
  - La soumission envoie `renames` et `stocksLoaded: initial.stocks` (anciennes clés).
- `StatusActions` affiche `warning` sous les boutons, avec `role="status"`, après un changement réussi.

- [ ] **Step 4: Run** — `npm test` et `npm run typecheck`. Expected: PASS.

- [ ] **Step 5: Verify in Edge**

Script `pw/product-rename.mjs` dans le dossier temporaire de session :
1. Créer un produit Couleur [Rouge, Bleu] avec un stock Rouge de 5.
2. Renommer Rouge en Bordeaux et enregistrer.
3. Rouvrir le produit. Expected : Bordeaux a un stock de 5.

- [ ] **Step 6: Commit**

`git commit -m "feat(products): valeurs d'option une par une, renommage sans perte de stock"`

---

### Task 4: Messages en français dans Produits et Livraison (spec 1.3)

**Files:**
- Create: `lib/zod-fr.ts`
- Modify: `lib/products.ts:12-17` (`parse`), `lib/shipping.ts:55`
- Test: `lib/zod-fr.test.ts`, `lib/products.int.test.ts`, `lib/shipping.int.test.ts`

**Interfaces:**
- Produces: `export const frenchErrorMap: z.ZodErrorMap`. Elle s'utilise avec `schema.safeParse(input, { errorMap: frenchErrorMap })`.

Les messages déjà écrits dans un schéma (`"Donnez un nom au produit"`) restent prioritaires. La carte ne remplace que les messages par défaut :

| Code zod | Message |
|---|---|
| `too_small` (chaîne, min 1) | « Champ obligatoire » |
| `too_small` (chaîne) | « {min} caractères au moins » |
| `too_big` (chaîne) | « {max} caractères au plus » |
| `too_small` (nombre) | « {min} au minimum » |
| `too_big` (nombre) | « {max} au maximum » |
| `invalid_type` (nombre attendu) | « Nombre attendu » |
| `not_integer` / `invalid_type` (entier) | « Nombre entier attendu » |
| autre | « Valeur invalide » |

Les nombres s'affichent au format `fr-FR`, avec un espace pour les milliers : « 100 000 au maximum ».

- [ ] **Step 1: Failing tests**
  - `zod-fr.test.ts` : `z.string().max(30)` sur 31 caractères donne « 30 caractères au plus ». `z.number().max(100_000)` sur 100 001 donne « 100 000 au maximum ».
  - `products.int.test.ts`, `message en français pour une valeur trop longue` : une valeur d'option de 31 caractères donne `error: "30 caractères au plus"` et `field: "optionAxes"`.
  - `shipping.int.test.ts` : un prix de 100 001 donne « 100 000 au maximum ».
- [ ] **Step 2: Run** — Expected: FAIL. Les messages sont en anglais.
- [ ] **Step 3: Implement** `frenchErrorMap`, et le passer aux deux `safeParse`.
- [ ] **Step 4: Run** — `npm test -- lib/zod-fr` et `npm run test:int -- lib/products lib/shipping`. Expected: PASS.
- [ ] **Step 5: Commit** — `git commit -m "fix(dashboard): messages d'erreur en français (produits, livraison)"`

---

### Task 5: Export CSV à l'heure d'Algérie, sans limite (spec 1.4)

**Files:**
- Modify: `lib/orders/status.ts:91-114` (`ordersToCsv`)
- Modify: `lib/orders/manage.ts:80-104` (`listOrdersForExport`)
- Modify: `app/(vendor)/(dashboard)/commandes/export/route.ts`
- Test: `lib/orders/status.test.ts`, `lib/orders/manage.int.test.ts`

**Interfaces:**
- Produces (`status.ts`) :
  ```ts
  export function algiersDateTime(date: Date): string; // "2026-11-26 15:04"
  export function algiersDay(date: Date): string;      // "2026-11-26"
  export const CSV_BOM_AND_HEADER: string;             // "﻿" + en-tête + "\r\n"
  export function csvLines(rows: OrderCsvRow[]): string; // lignes, chacune finie par "\r\n"
  ```
  `ordersToCsv(rows)` reste et vaut `CSV_BOM_AND_HEADER + csvLines(rows)`. Les tests existants le gardent.
- Produces (`manage.ts`) : `export async function* exportOrderBatches(userId: string, filters: OrderFilters, batchSize = 1000): AsyncGenerator<OrderCsvRow[]>`. Elle remplace `listOrdersForExport` et pagine par curseur `(createdAt desc, id desc)`.

- [ ] **Step 1: Failing tests**
  - `status.test.ts` : `algiersDateTime(new Date("2026-11-26T23:30:00Z"))` donne `"2026-11-27 00:30"` (UTC+1), et `algiersDay` de la même date donne `"2026-11-27"`.
  - `manage.int.test.ts`, `exporte toutes les commandes sur plusieurs lots` (Review Focus 4) : 5 commandes et `batchSize = 2` donnent 3 lots de 2, 2 et 1 lignes. Les références sont dans l'ordre du plus récent au plus ancien, sans doublon. Les commandes d'un autre vendeur sont absentes.
- [ ] **Step 2: Run** — Expected: FAIL.
- [ ] **Step 3: Implement**
  - La route renvoie un `ReadableStream` : `CSV_BOM_AND_HEADER`, puis `csvLines(lot)` pour chaque lot.
  - Le nom du fichier est `commandes-${algiersDay(new Date())}.csv`.
  - Les en-têtes de réponse restent ceux d'aujourd'hui.
- [ ] **Step 4: Run** — `npm test -- lib/orders` et `npm run test:int -- lib/orders`. Expected: PASS.
- [ ] **Step 5: Commit** — `git commit -m "fix(orders): export CSV à l'heure d'Algérie et sans plafond"`

---

### Task 6: Deux formulaires de commande sur une page (spec 1.5)

**Files:**
- Modify: `blocks/order-form/OrderForm.tsx` (ids `commande-*`, lignes 175-330 environ)
- Test: `blocks/commerce.test.tsx`

Les identifiants viennent d'un préfixe `useId()` : `${uid}-name`, `${uid}-phone`, `${uid}-${field}-error`, `${uid}-option-${axis}`, `${uid}-quantity`… L'ancre de section `#commande` (`ORDER_ANCHOR`) n'est pas modifiée : un bouton mène au premier formulaire.

- [ ] **Step 1: Failing test** — `deux formulaires sur une page ont des identifiants distincts`. On rend deux `OrderForm` dans un même conteneur, puis on vérifie deux choses : chaque `label[for]` pointe vers un champ de son propre formulaire, et `document.querySelectorAll("[id]")` ne contient aucun doublon.
- [ ] **Step 2: Run** — `npm test -- blocks/commerce`. Expected: FAIL (doublons).
- [ ] **Step 3: Implement** le préfixe `useId`. Les `aria-describedby` et `aria-labelledby` suivent.
- [ ] **Step 4: Run** — Expected: PASS. Les tests existants du formulaire passent toujours.
- [ ] **Step 5: Commit** — `git commit -m "fix(order-form): identifiants uniques par formulaire"`

---

### Task 7: Hôtes inconnus en mémoire bornée (spec 1.6)

**Files:**
- Create: `lib/unknown-hosts.ts`
- Modify: `lib/tenant.ts:34-41` (`getSiteByHost`)
- Test: `lib/unknown-hosts.test.ts`

**Interfaces:**
- Produces :
  ```ts
  export function createUnknownHosts(options: { max: number; ttlMs: number; now?: () => number }): {
    has(host: string): boolean; remember(host: string): void; size(): number;
  };
  export async function lookupKnownHost<T>(host: string, memory: ReturnType<typeof createUnknownHosts>, load: () => Promise<T | null>): Promise<T | null>;
  ```
- Valeurs : `max: 1000`, `ttlMs: 300_000`. Ce sont les 5 minutes de `CACHE_SECONDS`.

`getSiteByHost` ne laisse plus `unstable_cache` garder les `null`. La fonction mise en cache lève `UnknownHost` quand le site est absent : `unstable_cache` ne garde pas une erreur. `lookupKnownHost` l'attrape, retient l'hôte et renvoie `null`. Un hôte retenu ne touche plus la base jusqu'à l'expiration.

- [ ] **Step 1: Failing tests** (`unknown-hosts.test.ts`, avec une horloge simulée)
  - Au-delà de `max`, le plus ancien hôte est oublié, et `size()` ne dépasse jamais `max`.
  - Après `ttlMs`, `has` renvoie `false`.
  - `lookupKnownHost` n'appelle `load` qu'une fois pour un hôte inconnu revisité dans le délai, puis de nouveau après le délai.
  - Un hôte trouvé n'est jamais retenu.
- [ ] **Step 2: Run** — `npm test -- lib/unknown-hosts`. Expected: FAIL (module absent).
- [ ] **Step 3: Implement.** Une `Map` dans l'ordre d'insertion suffit pour oublier le plus ancien. Brancher la mémoire dans `getSiteByHost`.
- [ ] **Step 4: Run** — `npm test` et `npm run test:int -- lib/storefront lib/tenant-queries`. Expected: PASS.
- [ ] **Step 5: Commit** — `git commit -m "fix(tenant): mémoire des hôtes inconnus plafonnée"`

---

### Task 8: Largeur des boutons (spec 2.1, 2.2)

**Files:**
- Modify: `blocks/editor/resize.ts` (`stepValue`), `blocks/editor/EditableButton.tsx:120`
- Modify: `blocks/fields/groups.ts:105-108` (libellé « auto »)
- Modify: `blocks/style.ts` (`buttonProps`, largeur minimale)
- Test: `blocks/editor/resize.test.ts`, `blocks/style.test.tsx`

**Interfaces:**
- Produces: `stepValue(kind, value, direction, options?: { stretched?: boolean })`. Avec `stretched`, la valeur « auto » vaut 100 : -1 donne 90, et +1 donne « auto ».

Les règles :
- Le libellé de l'option « auto » devient « Automatique ». Ce n'est plus « selon le texte », car le bouton occupe la largeur dans la fiche produit et dans le formulaire.
- `EditableButton` passe `{ stretched: align === "stretch" }`.
- Un bouton à largeur en % reçoit `minWidth: "min(100%, max-content)"`.

- [ ] **Step 1: Failing tests**
  - `stepValue d'un bouton étiré part de 100` (Review Focus 5) : `stepValue("buttonWidth", "auto", -1, { stretched: true })` donne `90`, et la direction `+1` donne `"auto"`. Sans option, le comportement actuel ne change pas.
  - `style.test.tsx` : `buttonProps` d'un bouton à 30 % contient `minWidth: "min(100%, max-content)"`. Un bouton « auto » n'en a pas.
- [ ] **Step 2: Run** — `npm test -- blocks/editor/resize blocks/style`. Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** — Expected: PASS.
- [ ] **Step 5: Commit** — `git commit -m "fix(editor): bouton étiré au clavier, largeur minimale lisible"`

---

### Task 9: Images — poignées dans l'aperçu, proportions de la photo produit (spec 2.3, 2.4)

**Files:**
- Modify: `blocks/editor/ResizableImageBox.tsx:78` (`inset`)
- Modify: `blocks/editor/ImageToolbar.tsx` (`imageProp` et `altProp` facultatifs)
- Modify: `app/(vendor)/(editor)/edit/[pageId]/editor-config.ts:95-99` (`RESIZABLE.Product`)
- Test: `app/(vendor)/(editor)/edit/[pageId]/editor-config.test.ts`

**Interfaces:**
- Produces: `ImageToolbarProps = { blockId; imageProp?; altProp?; roundedProp?; widthProp? }`. Sans `imageProp`, les actions « Remplacer » et « Description » sont absentes : les photos du produit se gèrent dans Produits. « Proportions » est toujours présente.

Les règles :
- `RESIZABLE.Product = {}`.
- `ResizableImageBox` passe `inset` à `ResizeHandles` quand `shown.width === 100`.

- [ ] **Step 1: Failing test** (`editor-config.test.ts`) : le rendu éditeur du bloc Product, une fois sélectionné, contient une barre `role="toolbar"` nommée « Image », avec le bouton « Proportions » et sans le bouton « Remplacer ».
- [ ] **Step 2: Run** — Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** — `npm test` et `npm run typecheck`. Expected: PASS.
- [ ] **Step 5: Verify in Edge** (`pw/image-inset.mjs`)
  - Pour une image du bloc Image à 100 % en pleine largeur, le rectangle de chaque poignée reste dans celui de l'iframe d'aperçu.
  - Pour la fiche produit, « Proportions » puis « Cadre choisi » change `imageHeight`.
- [ ] **Step 6: Commit** — `git commit -m "fix(editor): poignées d'image dans l'aperçu, proportions de la photo produit"`

---

### Task 10: Fenêtres — clic hors de l'aperçu, repositionnement, lien trop long (spec 2.5, 2.6, 2.13)

**Files:**
- Modify: `blocks/editor/Popover.tsx:53-115`
- Modify: `blocks/editor/links.ts` (`linkError`)
- Test: `blocks/editor/popover.test.tsx`, `blocks/editor/links.test.ts`

Les règles :
- Écouter `pointerdown` aussi sur le document parent de l'iframe (`doc.defaultView?.parent?.document`, s'il est différent de `doc`). Échap le fait déjà.
- Un `ResizeObserver` sur le panneau rappelle `place()`.
- `linkError` renvoie « Lien trop long (500 caractères au plus) » au-delà de 500 caractères, après l'ajout de `https://`.

- [ ] **Step 1: Failing tests**
  - `links.test.ts` : `linkError("a".repeat(495) + ".com")` donne `null`. `linkError("https://" + "a".repeat(500))` donne « Lien trop long (500 caractères au plus) ».
  - `popover.test.tsx` : `ferme la fenêtre sur un clic dans le document parent`. Le Popover est rendu dans une iframe de test et le test simule un `pointerdown` sur le document parent : la fenêtre se ferme. `se replace quand elle grandit` : le `ResizeObserver` est simulé, sa fonction de rappel est déclenchée, et le `style.top` change quand la hauteur dépasse le bas de la fenêtre.
- [ ] **Step 2: Run** — `npm test -- blocks/editor/popover blocks/editor/links`. Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** — Expected: PASS.
- [ ] **Step 5: Verify in Edge** (`pw/popover-outside.mjs`) : on ouvre « Couleur du fond » d'une section, puis on clique dans la colonne des sections. La fenêtre se ferme.
- [ ] **Step 6: Commit** — `git commit -m "fix(editor): fenêtres fermées hors de l'aperçu, replacées, lien trop long expliqué"`

---

### Task 11: Une seule étape d'annulation par couleur glissée (spec 2.7)

**Files:**
- Modify: `blocks/editor/block-patch.ts:39-51` (`updateBlock`), `blocks/editor/use-block.ts` (`set`, `useBlockSetter`)
- Modify: `blocks/editor/ColorSwatches.tsx:60-66`, `blocks/fields/ColorField.tsx:67-73`
- Modify: les appelants de `ColorSwatches` dans `blocks/editor/panels.tsx`
- Test: `blocks/editor/block-patch.test.ts`

**Interfaces:**
- Produces :
  - `updateBlock(getPuck, id, change, options?: { recordHistory?: boolean })` ;
  - `set(path, value, options?)` et le setter renvoyé par `useBlockSetter`, qui transmettent `options` ;
  - `ColorSwatches` gagne `onPreview?: (value: string) => void`.

Les règles :
- `ColorSwatches` : pendant le glissé (`input`), appeler `onPreview`, qui fait un `set(path, v, { recordHistory: false })`. Au relâchement (événement natif `change`, écouté par une `ref`), appeler `onChange`, qui fait un `set` normal et enregistre.
- `ColorField` (panneau) : la couleur de la case suit le glissé dans un état local. `onChange` n'est appelé qu'au relâchement.

- [ ] **Step 1: Failing test** (`block-patch.test.ts`) : `updateBlock(..., { recordHistory: false })` envoie `dispatch` avec `recordHistory: false`. Sans option, l'action est envoyée sans la clé.
- [ ] **Step 2: Run** — Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** — `npm test`. Expected: PASS.
- [ ] **Step 5: Verify in Edge** (`pw/color-history.mjs`) : on fait cinq événements `input` puis un `change` sur « Autre couleur », puis un clic sur « Annuler ». La couleur d'avant le glissé revient en une fois.
- [ ] **Step 6: Commit** — `git commit -m "fix(editor): une couleur glissée = une étape d'annulation"`

---

### Task 12: État « Enregistré » après publication, aperçu 360 px (spec 2.8, 2.12)

**Files:**
- Modify: `app/(vendor)/(editor)/edit/[pageId]/shell/autosave.ts:83-86` (`markSaved`)
- Modify: `app/(vendor)/(editor)/edit/[pageId]/Editor.tsx:324` (390 → 360)
- Test: `app/(vendor)/(editor)/edit/[pageId]/shell/autosave.test.ts`

Règle : `markSaved(data)`, quand des changements en attente (`dirty`) valent exactement `data`, efface l'attente et le minuteur, puis passe l'état à `"saved"`.

- [ ] **Step 1: Failing test** — `markSaved efface une attente identique`. On fait `change(A)`, puis `markSaved(A)`, puis on avance le temps de 2 s : `save` n'est jamais appelé, le dernier état vaut `"saved"` et `isIdle()` vaut `true`. Avec `change(B)`, puis `markSaved(A)`, B est toujours enregistré.
- [ ] **Step 2: Run** — `npm test -- shell/autosave`. Expected: FAIL.
- [ ] **Step 3: Implement**, et passer l'aperçu téléphone à `360`.
- [ ] **Step 4: Run** — Expected: PASS.
- [ ] **Step 5: Commit** — `git commit -m "fix(editor): « Enregistré » après publication, aperçu téléphone 360 px"`

---

### Task 13: Modèles et accord IA (spec 2.9, 2.10, 2.11)

**Files:**
- Modify: `app/(vendor)/(editor)/edit/[pageId]/shell/apply-template.ts` (`applyTemplate`)
- Modify: `app/(vendor)/(editor)/edit/[pageId]/shell/TemplatesDialog.tsx:59,66` (nom du site, échec de suppression)
- Modify: `app/(vendor)/(dashboard)/sites/new/page.tsx`, `NewSiteForm.tsx:142-148`, `lib/site-create.ts:40-44`
- Test: `shell/apply-template.test.ts`, `lib/site-create.int.test.ts`

**Interfaces:**
- Produces :
  - `applyTemplate(current: unknown, template: unknown, siteName?: string): unknown`. Le nom de boutique du pied de page vient du pied de page actuel, sinon de `siteName`, sinon du modèle.
  - `NewSiteForm` reçoit la prop `aiTrainingConsent: boolean` (cochée par défaut si elle vaut vrai).
  - `createSiteForUser` : `aiTrainingConsent === false` retire l'accord (`false`, `at: null`). La valeur `undefined` ne change rien.

Le nom du site arrive dans `TemplatesDialog` par une prop `siteName`, passée depuis `Editor` (`site.name`).

- [ ] **Step 1: Failing tests**
  - `apply-template.test.ts`, `donne le nom du site au pied de page d'un modèle appliqué à une page sans pied de page` : la page courante n'a pas de Footer, et le modèle a `shopName: "Maison Lina"`. Avec `siteName: "Chez Amina"`, le Footer du résultat vaut `shopName: "Chez Amina"`.
  - `site-create.int.test.ts`, `retire l'accord quand la case est décochée` : un vendeur a déjà accepté, puis crée un second site avec `aiTrainingConsent: false`. Résultat : `aiTrainingConsent` vaut `false` et `aiTrainingConsentAt` vaut `null`.
- [ ] **Step 2: Run** — Expected: FAIL.
- [ ] **Step 3: Implement**
  - Dans `TemplatesDialog`, `remove` lit `{ ok }`. Si l'opération échoue, la fenêtre affiche « La suppression n'a pas abouti. Réessayez. » avec `role="alert"`, et la liste reste telle quelle.
  - `page.tsx` lit `aiTrainingConsentOf(userId)` et transmet la valeur.
- [ ] **Step 4: Run** — `npm test` et `npm run test:int -- lib/site-create`. Expected: PASS.
- [ ] **Step 5: Commit** — `git commit -m "fix(templates): nom du site au pied de page, échec de suppression visible, accord IA respecté"`

---

### Task 14: Versions — lecture côté serveur (spec 3)

**Files:**
- Modify: `lib/pages.ts` (deux fonctions)
- Modify: `app/(vendor)/(editor)/edit/[pageId]/actions.ts` (deux actions)
- Test: `lib/pages.int.test.ts`, et le test des gardes d'actions existant, qui couvre tous les `actions.ts`

**Interfaces:**
- Produces (`lib/pages.ts`) :
  ```ts
  export type PageVersionCard = { id: string; publishedAt: Date; live: boolean; restorable: boolean };
  export const MAX_LISTED_VERSIONS = 30;
  export async function listPageVersionsForUser(userId: string, pageId: string): Promise<PageVersionCard[] | null>; // null : page absente ou d'un autre vendeur
  export async function pageVersionForUser(userId: string, pageId: string, versionId: string): Promise<unknown | null>; // contenu revalidé, ou null
  ```
- Produces (`actions.ts`) :
  ```ts
  export async function listVersions(pageId: unknown): Promise<{ ok: true; versions: (Omit<PageVersionCard, "publishedAt"> & { publishedAt: string })[] } | { ok: false; error: string }>;
  export async function loadVersion(pageId: unknown, versionId: unknown): Promise<{ ok: true; data: unknown } | { ok: false; error: string }>;
  ```

Les règles :
- Les versions sont listées de la plus récente à la plus ancienne, 30 au plus.
- `live` est vrai pour la plus récente quand `page.published` existe.
- Si la page est publiée sans aucune ligne `PageVersion` (données de départ), la liste contient une seule carte `{ id: "live", live: true, restorable: false }`, avec `publishedAt` égal à `page.updatedAt`.
- `restorable` vaut `validatePageContent(content).ok`.
- Les messages d'erreur sont « Page introuvable » et « Version introuvable ».

- [ ] **Step 1: Failing tests** (`pages.int.test.ts`)
  - `liste les publications, la plus récente en ligne` : trois `publishPageForUser` donnent 3 cartes dans l'ordre décroissant, et seule la première a `live: true`.
  - `ne liste pas les versions d'un autre vendeur` (Review Focus 2) : `listPageVersionsForUser(B.id, pageDeA)` renvoie `null`, et `pageVersionForUser(B.id, pageDeA, versionDeA)` aussi.
  - `marque non restaurable une version invalide` (Review Focus 3) : une `PageVersion` est insérée directement en base avec `content: { content: [{ type: "Inconnu", props: {} }] }`. Elle est listée avec `restorable: false`, et `pageVersionForUser` renvoie `null` pour elle.
  - `limite la liste à 30 versions` : sur 31 publications, 30 cartes.
  - `page des données de départ` : une page avec `published` défini et sans aucune version donne une seule carte `live`.
- [ ] **Step 2: Run** — `npm run test:int -- lib/pages`. Expected: FAIL (fonctions absentes).
- [ ] **Step 3: Implement** les fonctions et les actions. Les actions sont gardées par `currentUserId()` et vérifient les identifiants avec `typeof === "string"`.
- [ ] **Step 4: Run** — `npm run test:int -- lib/pages` et `npm test` (garde des actions). Expected: PASS.
- [ ] **Step 5: Commit** — `git commit -m "feat(pages): liste et lecture des versions publiées"`

---

### Task 15: Versions — fenêtre « Versions » et restauration dans le brouillon (spec 3)

**Files:**
- Create: `app/(vendor)/(editor)/edit/[pageId]/shell/restore-version.ts`
- Create: `app/(vendor)/(editor)/edit/[pageId]/shell/VersionsDialog.tsx`
- Modify: `app/(vendor)/(editor)/edit/[pageId]/shell/TopBar.tsx` (`onOpenVersions`, bouton avant « Réglages de la page »)
- Modify: `app/(vendor)/(editor)/edit/[pageId]/Editor.tsx` (état d'ouverture, rendu de la fenêtre)
- Test: `shell/restore-version.test.ts`

**Interfaces:**
- Consumes: `listVersions`, `loadVersion` (tâche 14).
- Produces: `restoreVersion(current: unknown, version: unknown): unknown`. Elle renvoie la version, avec `root.props.title` et `root.props.productId` repris de la page actuelle quand ils y sont définis.

Ce que fait la fenêtre (même structure que `TemplatesDialog`, un `<dialog>` modal) :
- **En-tête :** titre « Versions publiées », bouton de fermeture « Fermer ».
- **Lignes de la liste :**
  - date au format `Intl.DateTimeFormat("fr-FR", { dateStyle: "full", timeStyle: "short", timeZone: "Africa/Algiers" })` ;
  - pour la version en ligne, le badge « En ligne » et pas de bouton ;
  - pour une version non restaurable, le texte « Version trop ancienne pour être restaurée » ;
  - sinon, un bouton « Restaurer ».
- **Restaurer :**
  - le bouton affiche d'abord une confirmation dans la fenêtre : « Remplacer votre brouillon par cette version ? », avec « Restaurer » et « Annuler » ;
  - ensuite, `dispatch({ type: "setData", data: restoreVersion(appState.data, data), recordHistory: true })`, puis la fenêtre se ferme.
- **Pied de la fenêtre :** « La restauration remplace votre brouillon. Rien n'est publié tant que vous ne cliquez pas sur « Publier ». »
- **Bouton de la barre du haut :** libellé « Versions », icône `History` de lucide-react.

- [ ] **Step 1: Failing test** (`restore-version.test.ts`) : la page actuelle a `title: "Nouveau titre"` et `productId: "p2"`, et la version a `title: "Ancien"`, `productId: "p1"` et 2 sections. Le résultat contient les 2 sections de la version, avec `title: "Nouveau titre"` et `productId: "p2"`.
- [ ] **Step 2: Run** — Expected: FAIL.
- [ ] **Step 3: Implement** `restoreVersion`, `VersionsDialog` et le branchement dans `TopBar` et `Editor`.
- [ ] **Step 4: Run** — `npm test`, `npm run typecheck` et `npm run lint`. Expected: PASS.
- [ ] **Step 5: Verify in Edge** (`pw/versions.mjs`)
  1. Publier, modifier le titre de la bannière, publier une deuxième fois.
  2. Ouvrir « Versions ». Expected : 2 lignes, et la première est marquée « En ligne ».
  3. Restaurer la seconde et confirmer. Expected : le titre d'origine revient dans l'aperçu, et le site public garde le titre modifié.
  4. Ctrl+Z. Expected : le titre modifié revient.
- [ ] **Step 6: Commit** — `git commit -m "feat(editor): fenêtre Versions, restauration dans le brouillon"`

---

### Task 16: Vérification d'ensemble

- [ ] **Step 1:** `npm test`, `npm run test:int`, `npm run typecheck`, `npm run lint` et `npm run build`. Expected : tout passe.
- [ ] **Step 2:** dans la sortie du build, la page publique `/s/[host]/[[...slug]]` a toujours 3 chunks pour environ 50 Ko, et `grep -l "puckeditor"` sur ses chunks ne renvoie rien.
- [ ] **Step 3:** rejouer les scripts Edge des tâches 3, 9, 10, 11 et 15 sur un build de production (`next start -p 3101`), comme dans les phases précédentes. Expected : tous OK.
- [ ] **Step 4:** relecture finale de toute la branche par un relecteur neuf (superpowers:executing-plans, Final Review). Corriger les points importants, avec un test qui échoue d'abord.
