// lib/page-kinds.ts — contenu de départ d'une nouvelle page du site, par type de page
// et dans la langue du site. Fonctions pures : le contenu est validé à l'écriture.

import type { PageLang } from "@/blocks/i18n";
import { sectionStyleSchema, typographySchema } from "@/blocks/style";

export const PAGE_KINDS = ["blank", "about", "contact", "terms"] as const;
export type PageKind = (typeof PAGE_KINDS)[number];

export function isPageKind(value: unknown): value is PageKind {
  return typeof value === "string" && (PAGE_KINDS as readonly string[]).includes(value);
}

export const PAGE_KIND_LABELS: Record<PageKind, { name: string; title: string; hint: string }> = {
  blank: { name: "Page vide", title: "", hint: "Un titre et un texte, à remplir." },
  about: { name: "À propos", title: "À propos", hint: "Votre histoire et vos engagements." },
  contact: { name: "Contact", title: "Contact", hint: "Comment vous joindre avant de commander." },
  terms: { name: "Conditions de vente", title: "Conditions de vente", hint: "Livraison, paiement, échanges et retours." },
};

type Text = { title: string; body: string };

const TEXTS: Record<PageLang, Record<Exclude<PageKind, "blank">, Text> & { blank: string }> = {
  fr: {
    blank: "<p>Écrivez ici le contenu de la page.</p>",
    about: {
      title: "Notre histoire",
      body: "<p>Racontez en quelques lignes qui vous êtes et pourquoi vous avez créé votre boutique.</p><p><strong>Nos engagements.</strong> Des produits choisis avec soin, une livraison partout en Algérie et le paiement à la réception.</p><p><strong>À votre écoute.</strong> Une question ? Nous vous répondons par téléphone avant et après votre commande.</p>",
    },
    contact: {
      title: "Nous contacter",
      body: "<p>Une question avant de commander ? Appelez-nous ou écrivez-nous : nous répondons du samedi au jeudi, de 9 h à 18 h.</p><p>Nos coordonnées sont en bas de cette page.</p>",
    },
    terms: {
      title: "Conditions de vente",
      body: "<p><strong>Commande.</strong> Après votre commande, nous vous appelons pour la confirmer avant l'envoi.</p><p><strong>Livraison.</strong> À domicile ou au bureau de livraison, en 2 à 5 jours ouvrables selon votre wilaya. Les frais sont indiqués avant de valider la commande.</p><p><strong>Paiement.</strong> En espèces, à la livraison.</p><p><strong>Échanges et retours.</strong> Sous 7 jours après la réception, article non utilisé et dans son emballage d'origine.</p>",
    },
  },
  ar: {
    blank: "<p>اكتب هنا محتوى الصفحة.</p>",
    about: {
      title: "قصتنا",
      body: "<p>احكِ في بضعة أسطر من أنت ولماذا أنشأت متجرك.</p><p><strong>التزاماتنا.</strong> منتجات مختارة بعناية، وتوصيل إلى كل الجزائر، والدفع عند الاستلام.</p><p><strong>في خدمتك.</strong> لديك سؤال؟ نجيبك عبر الهاتف قبل طلبك وبعده.</p>",
    },
    contact: {
      title: "اتصل بنا",
      body: "<p>لديك سؤال قبل الطلب؟ اتصل بنا أو راسلنا: نجيب من السبت إلى الخميس، من 9 صباحاً إلى 6 مساءً.</p><p>تجد معلومات الاتصال أسفل هذه الصفحة.</p>",
    },
    terms: {
      title: "شروط البيع",
      body: "<p><strong>الطلب.</strong> بعد طلبك، نتصل بك لتأكيده قبل الإرسال.</p><p><strong>التوصيل.</strong> إلى المنزل أو إلى مكتب التوصيل، خلال 2 إلى 5 أيام عمل حسب ولايتك. تظهر المصاريف قبل تأكيد الطلب.</p><p><strong>الدفع.</strong> نقداً عند الاستلام.</p><p><strong>الاستبدال والإرجاع.</strong> خلال 7 أيام من الاستلام، لمنتج غير مستعمل وفي تغليفه الأصلي.</p>",
    },
  },
};

const newId = (type: string) => `${type}-${crypto.randomUUID()}`;

/** Section de texte de départ d'une page (le titre de la page vide est celui de la page). */
export function kindBlocks(kind: PageKind, lang: PageLang, pageTitle: string): { type: string; props: Record<string, unknown> }[] {
  const text = kind === "blank" ? { title: pageTitle, body: TEXTS[lang].blank } : TEXTS[lang][kind];
  return [
    {
      type: "Text",
      props: {
        id: newId("Text"),
        title: text.title,
        body: text.body,
        align: "left",
        typography: typographySchema.parse({ titleSize: "l" }),
        style: sectionStyleSchema.parse({ spacing: "airy" }),
      },
    },
  ];
}

type Block = { type: string; props: Record<string, unknown> };
type PageData = { root?: { props?: Record<string, unknown> }; content?: Block[] };

/** Sections communes à toutes les pages : l'en-tête (en haut) et le pied de page (en bas). */
export const CHROME_TYPES = ["Header", "Footer"] as const;

/** En-tête et pied de page d'une page, avec de nouveaux identifiants. */
export function chromeOf(page: unknown): { header: Block[]; footer: Block[] } {
  const content = ((page ?? {}) as PageData).content ?? [];
  const copy = (block: Block) => ({ ...structuredClone(block), props: { ...structuredClone(block.props), id: newId(block.type) } });
  return {
    header: content.filter((block) => block.type === "Header").map(copy),
    footer: content.filter((block) => block.type === "Footer").map(copy),
  };
}

/** La page avec l'en-tête et le pied de page donnés à la place des siens. */
export function withChrome(page: unknown, chrome: { header: Block[]; footer: Block[] }): PageData {
  const data = structuredClone((page ?? {}) as PageData);
  const body = (data.content ?? []).filter((block) => !(CHROME_TYPES as readonly string[]).includes(block.type));
  return { ...data, content: [...chrome.header, ...body, ...chrome.footer] };
}

/** Réglages de la racine repris de l'accueil : langue, polices et thème. */
export const INHERITED_ROOT_PROPS = ["lang", "headingFont", "bodyFont", "brandColor", "corners"] as const;
