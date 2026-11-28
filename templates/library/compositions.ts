// templates/library/compositions.ts — les mises en page des modèles. Chacune a sa
// stratégie commerciale : ordre et choix des sections, type de bannière, fonds.

import { catalogue, collections, countdown, faq, features, footer, header, hero, image, imageText, orderForm, product, reviews, table, type Block, type Ctx } from "./sections";

export type Composition = { id: string; label: string; strategy: string; build: (ctx: Ctx, shopName: string) => (Block | null)[] };

export const LANDING_COMPOSITIONS: Composition[] = [
  {
    id: "classique",
    label: "Classique",
    strategy: "Bannière photo, fiche produit, avantages, avis, commande et FAQ : le parcours le plus sûr.",
    build: (ctx, shop) => [hero(ctx, "image"), product(ctx), features(ctx, 3, "soft"), reviews(ctx), orderForm(ctx), faq(ctx), footer(ctx, shop)],
  },
  {
    id: "offre-flash",
    label: "Offre flash",
    strategy: "Compte à rebours en tête et formulaire très tôt : pour une promotion limitée dans le temps.",
    build: (ctx, shop) => [countdown(ctx), hero(ctx, "color", true), product(ctx), orderForm(ctx, "white"), features(ctx, 3, "soft", "guarantees"), footer(ctx, shop)],
  },
  {
    id: "recit",
    label: "Récit de marque",
    strategy: "L'histoire et l'ambiance avant le produit : pour une marque qui se raconte.",
    build: (ctx, shop) => [hero(ctx, "centered"), imageText(ctx, "start", "soft"), features(ctx, 6, "white"), product(ctx), reviews(ctx, "soft"), orderForm(ctx), footer(ctx, shop)],
  },
  {
    id: "preuve-sociale",
    label: "Preuve sociale",
    strategy: "Les avis juste après la bannière : rassurer avant de montrer le prix.",
    build: (ctx, shop) => [hero(ctx, "split"), reviews(ctx, "soft"), product(ctx), imageText(ctx, "end"), faq(ctx), orderForm(ctx), footer(ctx, shop)],
  },
  {
    id: "fiche-technique",
    label: "Fiche technique",
    strategy: "Produit d'abord, puis caractéristiques détaillées et tableau : pour un achat réfléchi.",
    build: (ctx, shop) => [header(ctx, shop), product(ctx), image(ctx), features(ctx, 6, "soft"), table(ctx), faq(ctx), orderForm(ctx), footer(ctx, shop)],
  },
  {
    id: "express",
    label: "Express",
    strategy: "Le produit et le formulaire, rien d'autre : pour le trafic des publicités.",
    build: (ctx, shop) => [product(ctx), orderForm(ctx), features(ctx, 3, "dark", "guarantees"), footer(ctx, shop)],
  },
  {
    id: "probleme-solution",
    label: "Problème et solution",
    strategy: "Le besoin, la réponse, puis l'offre limitée : pour un produit qui résout un problème.",
    build: (ctx, shop) => [hero(ctx, "color"), imageText(ctx, "end"), features(ctx, 3, "soft"), countdown(ctx), orderForm(ctx, "white"), reviews(ctx, "soft"), footer(ctx, shop)],
  },
  {
    id: "luxe",
    label: "Luxe",
    strategy: "Grande bannière plein écran, texte aéré, photo d'ambiance : pour un produit haut de gamme.",
    build: (ctx, shop) => [hero(ctx, "tall", true), imageText(ctx, "end"), product(ctx), orderForm(ctx), footer(ctx, shop)],
  },
  {
    id: "benefices",
    label: "Bénéfices d'abord",
    strategy: "Six bénéfices sur fond sombre avant le produit : pour convaincre par les arguments.",
    build: (ctx, shop) => [hero(ctx, "centered", true), features(ctx, 6, "dark"), imageText(ctx, "start"), product(ctx), reviews(ctx), faq(ctx, "soft"), orderForm(ctx), footer(ctx, shop)],
  },
  {
    id: "lancement",
    label: "Lancement",
    strategy: "En-tête, bannière et compte à rebours : pour le lancement d'un nouveau produit.",
    build: (ctx, shop) => [header(ctx, shop), hero(ctx, "image", true), countdown(ctx), product(ctx), features(ctx, 3, "white"), orderForm(ctx), faq(ctx, "soft"), footer(ctx, shop)],
  },
];

export const STORE_COMPOSITIONS: Composition[] = [
  {
    id: "boutique-classique",
    label: "Boutique classique",
    strategy: "Bannière, catalogue, garanties et avis : une boutique complète et rassurante.",
    build: (ctx, shop) => [header(ctx, shop), hero(ctx, "image"), catalogue(ctx, "3"), imageText(ctx, "start", "soft"), features(ctx, 3, "dark", "guarantees"), reviews(ctx), footer(ctx, shop)],
  },
  {
    id: "collections",
    label: "Collections",
    strategy: "Les collections mises en avant avant la grille : pour un catalogue varié.",
    build: (ctx, shop) => [header(ctx, shop), hero(ctx, "color", true), collections(ctx), catalogue(ctx, "4"), imageText(ctx, "end"), features(ctx, 3, "soft"), footer(ctx, shop)],
  },
  {
    id: "promotions",
    label: "Promotions",
    strategy: "Compte à rebours et bannière partagée : une boutique tournée vers les offres.",
    build: (ctx, shop) => [header(ctx, shop), countdown(ctx), hero(ctx, "split"), catalogue(ctx, "3"), reviews(ctx, "soft"), faq(ctx), footer(ctx, shop)],
  },
  {
    id: "editorial",
    label: "Éditorial",
    strategy: "Photo d'ambiance et histoire avant une grille aérée : une boutique de marque.",
    build: (ctx, shop) => [header(ctx, shop), hero(ctx, "centered"), imageText(ctx, "start"), catalogue(ctx, "2"), footer(ctx, shop)],
  },
  {
    id: "confiance",
    label: "Confiance",
    strategy: "Six engagements, le catalogue, les avis et la FAQ : pour lever tous les doutes.",
    build: (ctx, shop) => [header(ctx, shop), hero(ctx, "image", true), features(ctx, 6, "soft", "guarantees"), catalogue(ctx, "3"), reviews(ctx), faq(ctx, "soft"), footer(ctx, shop)],
  },
  {
    id: "catalogue-direct",
    label: "Catalogue direct",
    strategy: "La grille des produits dès l'arrivée : pour un catalogue large et des clients décidés.",
    build: (ctx, shop) => [header(ctx, shop), catalogue(ctx, "4"), features(ctx, 3, "dark", "guarantees"), footer(ctx, shop)],
  },
  {
    id: "marque",
    label: "Marque",
    strategy: "Grande bannière, histoire, catalogue et ambiance : une boutique qui a du caractère.",
    build: (ctx, shop) => [header(ctx, shop), hero(ctx, "tall"), imageText(ctx, "end"), catalogue(ctx, "3"), reviews(ctx, "soft"), footer(ctx, shop)],
  },
  {
    id: "vitrine",
    label: "Vitrine nouveautés",
    strategy: "Bannière partagée et nouveautés en quatre colonnes : pour une boutique qui se renouvelle.",
    build: (ctx, shop) => [header(ctx, shop), hero(ctx, "split", true), catalogue(ctx, "4", "new"), features(ctx, 3, "white"), faq(ctx, "soft"), footer(ctx, shop)],
  },
];
