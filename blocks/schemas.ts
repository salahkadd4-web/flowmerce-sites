// blocks/schemas.ts — type de bloc → schéma de ses props.
// Seule définition de ce qu'est un bloc valide : utilisée à l'enregistrement
// (validatePageContent, strict) et à l'affichage (parsePageContent, bloc par bloc).

import type { z } from "zod";
import { FOOTER_FIELD_LABELS, footerSchema } from "@/blocks/footer/schema";
import { HERO_FIELD_LABELS, heroSchema } from "@/blocks/hero/schema";
import { IMAGE_FIELD_LABELS, imageSchema } from "@/blocks/image/schema";
import { IMAGE_TEXT_FIELD_LABELS, imageTextSchema } from "@/blocks/image-text/schema";
import { ORDER_FORM_FIELD_LABELS, orderFormSchema } from "@/blocks/order-form/schema";
import { PRODUCT_FIELD_LABELS, productSchema } from "@/blocks/product/schema";
import { TEXT_FIELD_LABELS, textSchema } from "@/blocks/text/schema";
import { COUNTDOWN_FIELD_LABELS, countdownSchema } from "@/blocks/countdown/schema";
import { CATALOGUE_FIELD_LABELS, catalogueSchema } from "@/blocks/catalogue/schema";
import { FAQ_FIELD_LABELS, faqSchema } from "@/blocks/faq/schema";
import { HEADER_FIELD_LABELS, headerSchema } from "@/blocks/header/schema";
import { FEATURES_FIELD_LABELS, featuresSchema } from "@/blocks/features/schema";
import { REVIEWS_FIELD_LABELS, reviewsSchema } from "@/blocks/reviews/schema";
import { SIZE_GUIDE_FIELD_LABELS, sizeGuideSchema } from "@/blocks/size-guide/schema";

export const BLOCK_TYPES = ["Hero", "Text", "Image", "Footer", "Product", "OrderForm", "Features", "Reviews", "Faq", "Countdown", "SizeGuide", "Header", "Catalogue", "ImageText"] as const;
export type BlockType = (typeof BLOCK_TYPES)[number];

export const BLOCK_SCHEMAS: Record<BlockType, z.ZodTypeAny> = {
  Hero: heroSchema,
  Text: textSchema,
  Image: imageSchema,
  Footer: footerSchema,
  Product: productSchema,
  OrderForm: orderFormSchema,
  Features: featuresSchema,
  Reviews: reviewsSchema,
  Faq: faqSchema,
  Countdown: countdownSchema,
  SizeGuide: sizeGuideSchema,
  Header: headerSchema,
  Catalogue: catalogueSchema,
  ImageText: imageTextSchema,
};

/** Nom du bloc tel que le vendeur le voit dans l'éditeur. */
export const BLOCK_LABELS: Record<BlockType, string> = {
  Hero: "Bannière",
  Text: "Texte",
  Image: "Image",
  Footer: "Pied de page",
  Product: "Fiche produit",
  OrderForm: "Formulaire de commande",
  Features: "Avantages",
  Reviews: "Avis clients",
  Faq: "Questions fréquentes",
  Countdown: "Offre limitée",
  SizeGuide: "Guide des tailles",
  Header: "En-tête",
  Catalogue: "Catalogue",
  ImageText: "Image et texte",
};

/** Ce que fait chaque bloc, sous son nom dans la colonne des blocs de l'éditeur. */
export const BLOCK_DESCRIPTIONS: Record<BlockType, string> = {
  Hero: "Titre, image et bouton d'appel",
  Product: "Photos, prix et choix du produit",
  Text: "Titre et paragraphes",
  OrderForm: "Commande payée à la livraison",
  Image: "Une photo, sa taille et sa légende",
  Footer: "Contacts, réseaux et politique de retour",
  Features: "Livraison, paiement, garantie : vos arguments en icônes",
  Reviews: "Témoignages et note moyenne de vos clients",
  Faq: "Les réponses aux doutes avant d'acheter",
  Countdown: "Promotion jusqu'à une date, avec compte à rebours",
  SizeGuide: "Tableau des tailles et conseil",
  Header: "Logo, menu des pages et panier",
  Catalogue: "Grille de vos produits, vers leur page",
  ImageText: "Une photo à côté d'un titre, d'un texte et d'un bouton",
};

export const BLOCK_FIELD_LABELS: Record<BlockType, Record<string, string>> = {
  Hero: HERO_FIELD_LABELS,
  Text: TEXT_FIELD_LABELS,
  Image: IMAGE_FIELD_LABELS,
  Footer: FOOTER_FIELD_LABELS,
  Product: PRODUCT_FIELD_LABELS,
  OrderForm: ORDER_FORM_FIELD_LABELS,
  Features: FEATURES_FIELD_LABELS,
  Reviews: REVIEWS_FIELD_LABELS,
  Faq: FAQ_FIELD_LABELS,
  Countdown: COUNTDOWN_FIELD_LABELS,
  SizeGuide: SIZE_GUIDE_FIELD_LABELS,
  Header: HEADER_FIELD_LABELS,
  Catalogue: CATALOGUE_FIELD_LABELS,
  ImageText: IMAGE_TEXT_FIELD_LABELS,
};

export function isBlockType(type: unknown): type is BlockType {
  return typeof type === "string" && (BLOCK_TYPES as readonly string[]).includes(type);
}
