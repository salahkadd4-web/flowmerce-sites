// templates/library/sections.ts — fabrique des sections d'un modèle à partir d'un
// secteur, d'une palette et d'une langue. Chaque section respecte le schéma de son
// bloc (validé par les tests de la bibliothèque).

import type { PageLang } from "@/blocks/i18n";
import type { Palette, Sector } from "./types";

export type Block = { type: string; props: Record<string, unknown> };
export type Ctx = { sector: Sector; palette: Palette; lang: PageLang; store: boolean; uid: string };

const TYPO = (titleSize = "l") => ({ titleSize, titleColor: "auto", textSize: "m", textColor: "auto" });

export function style(background: "default" | "color" | "image", color = "#ffffff", extra: Record<string, unknown> = {}) {
  return { background, backgroundColor: color, backgroundImage: null, overlay: 40, minHeight: 0, spacing: "airy", width: "normal", ...extra };
}

// Photos libres des modèles d'origine (public/templates/*, CREDITS.md) et leurs dimensions.
const PHOTO_SIZES: Record<string, Record<"banniere" | "ambiance", [number, number]>> = {
  mode: { banniere: [1920, 1280], ambiance: [1920, 2880] },
  chaussures: { banniere: [1920, 1282], ambiance: [1920, 1272] },
  beaute: { banniere: [1920, 2880], ambiance: [1920, 2557] },
  montres: { banniere: [1920, 2560], ambiance: [1920, 1280] },
  maison: { banniere: [1920, 1079], ambiance: [1920, 2880] },
};

// Description des photos d'ambiance (texte alternatif), comme dans les modèles d'origine.
const PHOTO_ALT: Record<string, { fr: string; ar: string }> = {
  mode: { fr: "Portant de vêtements aux tons neutres dans un appartement lumineux", ar: "علّاقة ملابس بألوان هادئة في شقة مضيئة" },
  chaussures: { fr: "Paire de chaussures en cuir noir lacées, posées sur un parquet", ar: "حذاء جلدي أسود برباط موضوع على أرضية خشبية" },
  beaute: { fr: "Flacons compte-gouttes et pot de crème sur un drap clair", ar: "قوارير بقطّارة وعلبة كريم على قماش فاتح" },
  montres: { fr: "Montre au cadran noir orné de planètes, au poignet", ar: "ساعة بمينا أسود مزيّن بالكواكب على المعصم" },
  maison: { fr: "Bols en céramique blanche et ustensiles en bois sur un plan de travail lumineux", ar: "أوعية خزفية بيضاء وأدوات خشبية على سطح مطبخ مضيء" },
};

function sized(ctx: Ctx, name: "banniere" | "ambiance") {
  const size = ctx.sector.photos ? PHOTO_SIZES[ctx.sector.photos]?.[name] : undefined;
  return size ? { url: `/templates/${ctx.sector.photos}/${name}.webp`, width: size[0], height: size[1] } : null;
}

const id = (ctx: Ctx, name: string) => `${name}-${ctx.uid}`;

// Textes communs, dans les deux langues.
const COMMON = {
  fr: {
    order: "Commander maintenant",
    orderTitle: "Commandez maintenant, payez à la livraison",
    submit: "Confirmer la commande",
    reviewsTitle: "Ils nous ont fait confiance",
    faqTitle: "Questions fréquentes",
    featuresTitle: "Pourquoi commander chez nous",
    guaranteesTitle: "Commandez l'esprit tranquille",
    catalogueTitle: "Nos produits",
    newTitle: "Nouveautés",
    collectionsTitle: "Nos collections",
    menu: { home: "Accueil", catalogue: "Catalogue", about: "À propos", contact: "Contact", order: "Commander" },
    footerLinks: [
      ["Conditions de vente", "/conditions-de-vente"],
      ["Confidentialité", "/confidentialite"],
      ["Retours et remboursements", "/retours"],
      ["Questions fréquentes", "/faq"],
    ],
    returnPolicy: "<p>Échange ou remboursement sous 7 jours après la livraison, article non utilisé et dans son emballage d'origine.</p>",
    guarantees: [
      { icon: "truck", title: "Livraison 69 wilayas", text: "À domicile ou au bureau de livraison le plus proche." },
      { icon: "banknote", title: "Paiement à la livraison", text: "Vous réglez en espèces, une fois le colis entre vos mains." },
      { icon: "phone", title: "Confirmation par téléphone", text: "Nous vous appelons avant l'envoi pour vérifier votre commande." },
    ],
    faq: [
      { question: "Quand vais-je recevoir ma commande ?", answer: "En 2 à 5 jours ouvrables selon votre wilaya. Nous vous appelons avant l'envoi pour confirmer l'adresse." },
      { question: "Comment se passe le paiement ?", answer: "En espèces, à la livraison. Vous ne payez rien en ligne." },
    ],
    offerText: "Profitez du prix réduit avant la fin de l'offre. Livraison partout en Algérie, paiement à la livraison.",
  },
  ar: {
    order: "اطلب الآن",
    orderTitle: "اطلب الآن وادفع عند الاستلام",
    submit: "تأكيد الطلب",
    reviewsTitle: "زبائن وثقوا بنا",
    faqTitle: "الأسئلة الشائعة",
    featuresTitle: "لماذا تطلب منا",
    guaranteesTitle: "اطلب وأنت مطمئن",
    catalogueTitle: "منتجاتنا",
    newTitle: "الجديد",
    collectionsTitle: "تشكيلاتنا",
    menu: { home: "الرئيسية", catalogue: "الكتالوج", about: "من نحن", contact: "اتصل بنا", order: "اطلب" },
    footerLinks: [
      ["شروط البيع", "/conditions-de-vente"],
      ["الخصوصية", "/confidentialite"],
      ["الإرجاع والاسترداد", "/retours"],
      ["الأسئلة الشائعة", "/faq"],
    ],
    returnPolicy: "<p>استبدال أو استرجاع خلال 7 أيام من التوصيل، لمنتج غير مستعمل وفي تغليفه الأصلي.</p>",
    guarantees: [
      { icon: "truck", title: "التوصيل إلى 69 ولاية", text: "إلى المنزل أو إلى أقرب مكتب توصيل." },
      { icon: "banknote", title: "الدفع عند الاستلام", text: "تدفع نقداً عندما يصبح الطرد بين يديك." },
      { icon: "phone", title: "تأكيد عبر الهاتف", text: "نتصل بك قبل الإرسال للتحقق من طلبك." },
    ],
    extra: [
      { icon: "shield", title: "جودة مضمونة", text: "نتحقق من كل منتج قبل الإرسال." },
      { icon: "rotate", title: "استبدال سهل", text: "خلال 7 أيام من الاستلام." },
      { icon: "heart", title: "خدمة قريبة", text: "نجيب على أسئلتك قبل الطلب وبعده." },
    ],
    faq: [
      { question: "متى يصلني طلبي؟", answer: "خلال 2 إلى 5 أيام عمل حسب ولايتك. نتصل بك قبل الإرسال لتأكيد العنوان." },
      { question: "كيف يتم الدفع؟", answer: "نقداً عند الاستلام. لا تدفع أي شيء عبر الإنترنت." },
      { question: "هل يمكنني استبدال المنتج؟", answer: "نعم، خلال 7 أيام من الاستلام إذا لم يُستعمل." },
    ],
    reviews: [
      ["أمينة", "الجزائر", "المنتج مطابق للصور ووصل بسرعة."],
      ["كريم", "وهران", "اتصلوا بي قبل الإرسال ودفعت عند الاستلام. خدمة جدية."],
      ["سارة", "قسنطينة", "جودة ممتازة، أنصح به."],
    ],
    offerText: "استفد من السعر المخفّض قبل نهاية العرض. التوصيل إلى كل الجزائر والدفع عند الاستلام.",
  },
} as const;

export const common = (lang: PageLang) => COMMON[lang];

const heroText = (ctx: Ctx, alt = false) => {
  if (ctx.lang === "ar") return alt ? ctx.sector.ar.heroAlt : ctx.sector.ar.hero;
  return alt ? ctx.sector.heroAlt : ctx.sector.hero;
};

const buttonHref = (ctx: Ctx) => (ctx.store ? "/catalogue" : `#produit-${id(ctx, "produit")}`);
const buttonLabel = (ctx: Ctx) => (ctx.lang === "ar" ? common("ar").order : ctx.store ? "Voir les produits" : ctx.sector.hero.button);

export type HeroVariant = "image" | "color" | "split" | "centered" | "tall";

export function hero(ctx: Ctx, variant: HeroVariant, alt = false): Block {
  const text = heroText(ctx, alt);
  const banner = sized(ctx, "banniere");
  const useImage = (variant === "image" || variant === "tall") && banner;
  const dark = useImage || variant === "color" || ((variant === "image" || variant === "tall") && !banner);
  return {
    type: "Hero",
    props: {
      id: id(ctx, "banniere"),
      title: text.title,
      subtitle: `<p>${text.subtitle}</p>`,
      image: variant === "split" && banner ? banner : null,
      imageAlt: "",
      imageWidth: 100,
      imageHeight: variant === "split" ? 60 : null,
      buttonLabel: buttonLabel(ctx),
      buttonHref: buttonHref(ctx),
      align: variant === "color" || variant === "split" ? "left" : "center",
      typography: { titleSize: variant === "tall" ? "xl" : "l", titleColor: dark ? "#ffffff" : "auto", textSize: "l", textColor: dark ? "#ffffff" : "auto" },
      button: dark ? { color: "#ffffff", textColor: ctx.palette.dark, size: "l", width: "auto" } : { color: "auto", textColor: "auto", size: "l", width: "auto" },
      style: useImage
        ? { ...style("image", "#ffffff"), backgroundImage: banner, overlay: 50, minHeight: variant === "tall" ? 80 : 0 }
        : dark
          ? style("color", ctx.palette.dark, variant === "tall" ? { minHeight: 70 } : {})
          : style("color", variant === "centered" ? "#ffffff" : ctx.palette.soft),
    },
  };
}

export function product(ctx: Ctx): Block {
  return {
    type: "Product",
    props: {
      id: id(ctx, "produit"),
      buttonLabel: common(ctx.lang).order,
      imageWidth: 100,
      imageHeight: null,
      thumbSize: "m",
      typography: TYPO("m"),
      button: { color: "auto", textColor: "auto", size: "l", width: "auto" },
      style: style("color", "#ffffff", { spacing: "normal" }),
    },
  };
}

export function orderForm(ctx: Ctx, background: "soft" | "white" = "soft"): Block {
  const t = common(ctx.lang);
  return {
    type: "OrderForm",
    props: {
      id: id(ctx, "commande"),
      title: t.orderTitle,
      submitLabel: t.submit,
      typography: TYPO("m"),
      button: { color: "auto", textColor: "auto", size: "l", width: "auto" },
      style: style("color", background === "soft" ? ctx.palette.soft : "#ffffff", { spacing: "normal" }),
    },
  };
}

export function features(ctx: Ctx, count: 3 | 6, tone: "dark" | "soft" | "white", kind: "sector" | "guarantees" = "sector"): Block {
  const t = common(ctx.lang);
  const sector = ctx.lang === "ar" ? [...t.guarantees] : kind === "guarantees" ? [...t.guarantees] : ctx.sector.features;
  const more = ctx.lang === "ar" ? [...COMMON.ar.extra] : kind === "guarantees" ? ctx.sector.features : [...t.guarantees];
  const items = count === 3 ? sector.slice(0, 3) : [...sector.slice(0, 3), ...more.slice(0, 3)];
  return {
    type: "Features",
    props: {
      id: id(ctx, count === 6 ? "avantages6" : "avantages"),
      title: kind === "guarantees" ? t.guaranteesTitle : t.featuresTitle,
      items: items.map((item) => ({ icon: item.icon, title: item.title, text: item.text })),
      typography: TYPO(),
      style: style("color", tone === "dark" ? ctx.palette.dark : tone === "soft" ? ctx.palette.soft : "#ffffff"),
    },
  };
}

export function reviews(ctx: Ctx, tone: "soft" | "white" = "white"): Block {
  const items = ctx.lang === "ar" ? COMMON.ar.reviews : ctx.sector.reviews;
  return {
    type: "Reviews",
    props: {
      id: id(ctx, "avis"),
      title: common(ctx.lang).reviewsTitle,
      showAverage: true,
      items: items.map(([name, city, text], index) => ({ name, city, rating: index === 2 ? 4 : 5, text })),
      typography: TYPO(),
      style: style("color", tone === "soft" ? ctx.palette.soft : "#ffffff"),
    },
  };
}

export function faq(ctx: Ctx, tone: "soft" | "white" = "white"): Block {
  const t = common(ctx.lang);
  const items = ctx.lang === "ar" ? [...COMMON.ar.faq] : [...t.faq, ...ctx.sector.faq];
  return { type: "Faq", props: { id: id(ctx, "faq"), title: t.faqTitle, items, typography: TYPO(), style: style("color", tone === "soft" ? ctx.palette.soft : "#ffffff") } };
}

export function countdown(ctx: Ctx): Block {
  return {
    type: "Countdown",
    props: {
      id: id(ctx, "offre"),
      title: ctx.lang === "ar" ? ctx.sector.ar.offer : ctx.sector.offer,
      text: common(ctx.lang).offerText,
      // Sans date : la section n'est affichée qu'une fois la date de fin choisie par le vendeur.
      endsAt: "",
      typography: TYPO(),
      style: style("color", ctx.palette.dark, { spacing: "normal" }),
    },
  };
}

export function story(ctx: Ctx, tone: "soft" | "white" = "soft", align: "left" | "center" = "center"): Block {
  const text = ctx.lang === "ar" ? ctx.sector.ar.story : ctx.sector.story;
  return {
    type: "Text",
    props: { id: id(ctx, "histoire"), title: text.title, body: text.body, align, typography: TYPO(), style: style("color", tone === "soft" ? ctx.palette.soft : "#ffffff", { width: "narrow" }) },
  };
}

export function collections(ctx: Ctx): Block {
  const names = ctx.lang === "ar" ? ctx.sector.ar.categories : ctx.sector.categories;
  return {
    type: "Text",
    props: {
      id: id(ctx, "collections"),
      title: common(ctx.lang).collectionsTitle,
      body: `<p>${names.map((name) => `<strong>${name}</strong>`).join(" · ")}</p>`,
      align: "center",
      typography: TYPO(),
      style: style("color", ctx.palette.soft, { spacing: "normal", width: "narrow" }),
    },
  };
}

export function image(ctx: Ctx): Block | null {
  const ambiance = sized(ctx, "ambiance");
  if (!ambiance) return null;
  return {
    type: "Image",
    props: { id: id(ctx, "ambiance"), image: ambiance, alt: PHOTO_ALT[ctx.sector.photos ?? ""]?.[ctx.lang] ?? "Photo", caption: "", width: "contained", imageWidth: 80, imageHeight: null, rounded: "soft", style: style("color", "#ffffff") },
  };
}

export function table(ctx: Ctx): Block | null {
  // Tableau en français seulement : ses en-têtes et unités dépendent du secteur.
  if (!ctx.sector.table || ctx.lang === "ar") return null;
  const { title, headers, rows, note } = ctx.sector.table;
  const row = (cells: string[]) => Object.fromEntries(["c1", "c2", "c3", "c4", "c5"].map((key, index) => [key, cells[index] ?? ""]));
  return { type: "SizeGuide", props: { id: id(ctx, "tableau"), title, headers: row(headers), rows: rows.map(row), note, typography: TYPO(), style: style("color", "#ffffff") } };
}

export function catalogue(ctx: Ctx, columns: "2" | "3" | "4", titleKind: "products" | "new" = "products"): Block {
  const t = common(ctx.lang);
  return {
    type: "Catalogue",
    props: { id: "catalogue", title: titleKind === "new" ? t.newTitle : t.catalogueTitle, selection: "all", chosen: [], columns, typography: TYPO(), style: style("color", "#ffffff", { width: "wide" }) },
  };
}

export function header(ctx: Ctx, shopName: string): Block {
  const m = common(ctx.lang).menu;
  const links = ctx.store
    ? [
        { label: m.home, href: "/" },
        { label: m.catalogue, href: "/catalogue" },
        { label: m.about, href: "/a-propos" },
        { label: m.contact, href: "/contact" },
      ]
    : [{ label: m.order, href: "#commande" }];
  return {
    type: "Header",
    props: { id: id(ctx, "entete"), shopName, logo: null, links, showCart: ctx.store, sticky: true, typography: TYPO("m"), style: style("color", "#ffffff", { spacing: "compact" }) },
  };
}

export function footer(ctx: Ctx, shopName: string): Block {
  const t = common(ctx.lang);
  return {
    type: "Footer",
    props: {
      id: id(ctx, "pied"),
      shopName,
      phone: "",
      email: "",
      facebook: "",
      instagram: "",
      tiktok: "",
      returnPolicy: t.returnPolicy,
      links: ctx.store ? t.footerLinks.map(([label, href]) => ({ label, href })) : [],
      typography: TYPO("m"),
      style: style("color", ctx.palette.dark, { spacing: "normal" }),
    },
  };
}
