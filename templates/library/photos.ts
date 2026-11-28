// templates/library/photos.ts — photos libres de chaque secteur (Pixabay, licence
// libre d'usage commercial, servies par le site : public/templates/lib-<secteur>/,
// auteurs dans public/templates/CREDITS.md). Toutes ont les mêmes formats :
// bannière 1280 × 800, ambiance 720 × 900 (portrait), produits 800 × 800 (carrés).

import type { PageLang } from "@/blocks/i18n";

export type PhotoName = "banniere" | "ambiance" | "produit-1" | "produit-2" | "produit-3" | "produit-4";
export type Photo = { url: string; width: number; height: number };

const SIZES: Record<"banniere" | "ambiance" | "produit", [number, number]> = {
  banniere: [1280, 800],
  ambiance: [720, 900],
  produit: [800, 800],
};

/** Nombre de photos de produit par secteur (une par produit de démonstration). */
export const PRODUCT_PHOTOS = 4;

export function sectorPhoto(sectorId: string, name: PhotoName): Photo {
  const [width, height] = SIZES[name.startsWith("produit") ? "produit" : (name as "banniere" | "ambiance")];
  return { url: `/templates/lib-${sectorId}/${name}.webp`, width, height };
}

type Alt = { fr: string; ar: string };

// Ce que montre chaque photo (texte alternatif), dans les deux langues.
const ALT: Record<string, { banniere: Alt; ambiance: Alt }> = {
  "mode-homme": {
    banniere: { fr: "Boutique de vêtements pour homme aux portants bien rangés", ar: "متجر ملابس رجالية بعلّاقات مرتّبة" },
    ambiance: { fr: "Pulls et chemises pliés sur une étagère", ar: "كنزات وقمصان مطويّة على رفّ" },
  },
  "mode-femme": {
    banniere: { fr: "Portant de robes aux motifs colorés", ar: "علّاقة فساتين بنقوش ملوّنة" },
    ambiance: { fr: "Robe rose pâle suspendue près d'un bouquet d'herbes de la pampa", ar: "فستان وردي فاتح معلّق بجانب باقة من عشب البامباس" },
  },
  "mode-enfant": {
    banniere: { fr: "Vêtements d'enfant sur des cintres colorés", ar: "ملابس أطفال على علّاقات ملوّنة" },
    ambiance: { fr: "Chaussons tricotés roses posés sur des vêtements de bébé", ar: "حذاء صوفي وردي على ملابس رضيع" },
  },
  chaussures: {
    banniere: { fr: "Baskets en marche sur un quai au coucher du soleil", ar: "حذاء رياضي يمشي على رصيف عند الغروب" },
    ambiance: { fr: "Rangée de chaussures en cuir", ar: "صفّ من الأحذية الجلدية" },
  },
  sacs: {
    banniere: { fr: "Boutique de sacs à main sur des étagères éclairées", ar: "متجر حقائب يد على رفوف مضاءة" },
    ambiance: { fr: "Sac en cuir marron posé sur une pierre", ar: "حقيبة جلدية بنية موضوعة على حجر" },
  },
  beaute: {
    banniere: { fr: "Flacon d'huile de soin entouré de fleurs blanches", ar: "قارورة زيت للعناية محاطة بأزهار بيضاء" },
    ambiance: { fr: "Pot de crème rose posé dans des pétales", ar: "علبة كريم وردي بين البتلات" },
  },
  parfumerie: {
    banniere: { fr: "Flacon de parfum doré sur un fond de soie", ar: "قارورة عطر ذهبية على خلفية حريرية" },
    ambiance: { fr: "Flacon de parfum vert gravé de fleurs, avec sa poire", ar: "قارورة عطر خضراء منقوشة بالأزهار مع مضخّتها" },
  },
  bijoux: {
    banniere: { fr: "Deux alliances en or sur un fond blanc", ar: "خاتمان من الذهب على خلفية بيضاء" },
    ambiance: { fr: "Montre classique au poignet", ar: "ساعة كلاسيكية على المعصم" },
  },
  maison: {
    banniere: { fr: "Salon clair aux étagères et aux tons chaleureux", ar: "صالون مضيء برفوف وألوان دافئة" },
    ambiance: { fr: "Plantes et vases en verre près d'une fenêtre", ar: "نباتات وأوانٍ زجاجية قرب النافذة" },
  },
  mobilier: {
    banniere: { fr: "Salon moderne avec canapé clair et lampadaire", ar: "صالون عصري بأريكة فاتحة ومصباح أرضي" },
    ambiance: { fr: "Buffet en bois et fauteuil contre un mur blanc", ar: "خزانة خشبية وكرسي أمام جدار أبيض" },
  },
  electromenager: {
    banniere: { fr: "Cuisine équipée lumineuse avec îlot central", ar: "مطبخ مجهّز ومضيء بجزيرة في الوسط" },
    ambiance: { fr: "Casseroles et appareils sur un plan de travail", ar: "قدور وأجهزة على سطح المطبخ" },
  },
  electronique: {
    banniere: { fr: "Casque, clavier et carnet sur un bureau rose", ar: "سماعة ولوحة مفاتيح ودفتر على مكتب وردي" },
    ambiance: { fr: "Montre connectée posée sur un fond clair", ar: "ساعة ذكية على خلفية فاتحة" },
  },
  telephones: {
    banniere: { fr: "Mains tenant un smartphone", ar: "يدان تمسكان هاتفاً ذكياً" },
    ambiance: { fr: "Smartphone branché à son chargeur", ar: "هاتف ذكي موصول بشاحنه" },
  },
  sport: {
    banniere: { fr: "Haltères et barre de musculation au sol", ar: "أثقال وقضيب رفع على الأرض" },
    ambiance: { fr: "Ballon de gym et élastiques sur un parquet", ar: "كرة رياضية وأحزمة مقاومة على أرضية خشبية" },
  },
  sante: {
    banniere: { fr: "Galets empilés devant des bambous", ar: "حصى مكدّسة أمام نبات الخيزران" },
    ambiance: { fr: "Flacons d'huile et brins de lavande", ar: "قوارير زيت وأغصان خزامى" },
  },
  alimentation: {
    banniere: { fr: "Pots de miel au soleil sur une table de jardin", ar: "برطمانات عسل تحت الشمس على طاولة في الحديقة" },
    ambiance: { fr: "Carafe d'huile d'olive, olives et rameaux d'olivier", ar: "إبريق زيت زيتون وزيتون وأغصان زيتون" },
  },
  artisanat: {
    banniere: { fr: "Poteries en terre cuite empilées", ar: "أوانٍ فخارية مكدّسة" },
    ambiance: { fr: "Vases en céramique dans un atelier", ar: "مزهريات خزفية في ورشة" },
  },
  animalerie: {
    banniere: { fr: "Chiens et chats assis côte à côte sur un fond rose", ar: "كلاب وقطط جالسة جنباً إلى جنب على خلفية وردية" },
    ambiance: { fr: "Chat endormi sur un lit douillet", ar: "قطّ نائم على سرير مريح" },
  },
  auto: {
    banniere: { fr: "Voiture décapotable ancienne au milieu d'un champ", ar: "سيارة مكشوفة قديمة وسط حقل" },
    ambiance: { fr: "Main lavant une carrosserie avec une éponge", ar: "يد تغسل هيكل السيارة بإسفنجة" },
  },
  fournitures: {
    banniere: { fr: "Crayons de couleur taillés", ar: "أقلام تلوين مبريّة" },
    ambiance: { fr: "Cahier ouvert et stylo sur une table en bois", ar: "دفتر مفتوح وقلم على طاولة خشبية" },
  },
  jardinage: {
    banniere: { fr: "Brouette dans un jardin verdoyant", ar: "عربة يد في حديقة خضراء" },
    ambiance: { fr: "Mains gantées plantant des semis", ar: "يدان بقفازين تزرعان شتلات" },
  },
  numerique: {
    banniere: { fr: "Ordinateur portable et tablette graphique vus de dessus", ar: "حاسوب محمول ولوح رسم من الأعلى" },
    ambiance: { fr: "Ordinateur portable posé sur une pile de livres", ar: "حاسوب محمول على كومة كتب" },
  },
  generaliste: {
    banniere: { fr: "Portant de vêtements devant une boutique", ar: "علّاقة ملابس أمام متجر" },
    ambiance: { fr: "Paquets cadeaux roses noués d'un ruban", ar: "علب هدايا وردية بشريط" },
  },
};

export function photoAlt(sectorId: string, name: "banniere" | "ambiance", lang: PageLang): string {
  return ALT[sectorId]?.[name][lang] ?? "";
}

export const PHOTO_SECTORS = Object.keys(ALT);
