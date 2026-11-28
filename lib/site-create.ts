// lib/site-create.ts — création d'un site à partir d'un modèle de landing page.
//
// Le tenant du vendeur naît avec son premier site (§4.5). Le site est créé en
// brouillon : rien n'est public avant la première publication.

import { Prisma } from "@prisma/client";
import { z } from "zod";
import { mediaSchema, phoneSchema, type MediaValue } from "@/blocks/shared";
import { WILAYAS } from "@/lib/algeria/wilayas";
import { productInputSchema } from "@/lib/product-input";
import { prisma } from "@/lib/prisma";
import { frenchErrorMap } from "@/lib/zod-fr";
import { validateSubdomain } from "@/lib/subdomain";
import { customTemplateForUser } from "@/lib/custom-templates";
import { isPageLang, type PageLang } from "@/blocks/i18n";
import { createSitePageForUser } from "@/lib/site-pages";
import type { PageKind } from "@/lib/page-kinds";
import { pageFromData, templateById, templateData } from "@/templates";

/** Pages créées avec une boutique, dans la langue du site (adresses en lettres latines). */
const STORE_PAGES: Record<PageLang, { title: string; slug: string; kind: PageKind }[]> = {
  fr: [
    { title: "À propos", slug: "a-propos", kind: "about" },
    { title: "Contact", slug: "contact", kind: "contact" },
    { title: "Questions fréquentes", slug: "faq", kind: "faq" },
    { title: "Conditions générales de vente", slug: "conditions-de-vente", kind: "terms" },
    { title: "Politique de confidentialité", slug: "confidentialite", kind: "privacy" },
    { title: "Retours et remboursements", slug: "retours", kind: "returns" },
  ],
  ar: [
    { title: "من نحن", slug: "a-propos", kind: "about" },
    { title: "اتصل بنا", slug: "contact", kind: "contact" },
    { title: "الأسئلة الشائعة", slug: "faq", kind: "faq" },
    { title: "شروط البيع العامة", slug: "conditions-de-vente", kind: "terms" },
    { title: "سياسة الخصوصية", slug: "confidentialite", kind: "privacy" },
    { title: "الإرجاع والاسترداد", slug: "retours", kind: "returns" },
  ],
};

export type CreateSiteField = "name" | "subdomain" | "phone" | "template" | "productName" | "price" | "comparePrice" | "stock" | "shippingHome" | "shippingOffice";

type CreateResult = { ok: true; siteId: string; pageId: string } | { ok: false; field: CreateSiteField; error: string };

/** Produit saisi dans l'assistant : sans option, une photo au plus. */
export type StarterProduct = { name: string; price: number; comparePrice: number | null; stock: number; image: MediaValue | null };

/** Livraison saisie dans l'assistant : un prix pour toutes les wilayas. */
export type StarterShipping = { home: number; office: number | null };

const PRODUCT_FIELDS: Record<string, CreateSiteField> = { name: "productName", price: "price", comparePrice: "comparePrice", stocks: "stock" };

function parseProduct(product: StarterProduct): { ok: true; data: Prisma.ProductCreateWithoutTenantInput } | { ok: false; field: CreateSiteField; error: string } {
  const image = product.image ? mediaSchema.safeParse(product.image) : null;
  if (image && !image.success) return { ok: false, field: "productName", error: "Photo invalide" };
  const parsed = productInputSchema.safeParse(
    {
      name: product.name,
      description: "",
      price: product.price,
      comparePrice: product.comparePrice,
      images: image?.success ? [image.data] : [],
      optionAxes: [],
      stocks: { "": product.stock },
      active: true,
    },
    { errorMap: frenchErrorMap },
  );
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return { ok: false, field: PRODUCT_FIELDS[String(issue?.path[0])] ?? "productName", error: issue?.message ?? "Produit invalide" };
  }
  const data = parsed.data;
  return {
    ok: true,
    data: {
      name: data.name,
      description: "",
      price: data.price,
      comparePrice: data.comparePrice,
      images: data.images as Prisma.InputJsonValue,
      optionAxes: [],
      active: true,
      variants: { create: [{ options: {}, stock: data.stocks[""] ?? 0 }] },
    },
  };
}

const shippingPrice = z.number({ invalid_type_error: "Prix en dinars" }).int("Prix en dinars entiers").min(0, "Prix positif").max(100_000);

function parseShipping(shipping: StarterShipping): { ok: true; data: StarterShipping } | { ok: false; field: CreateSiteField; error: string } {
  const home = shippingPrice.safeParse(shipping.home, { errorMap: frenchErrorMap });
  if (!home.success) return { ok: false, field: "shippingHome", error: home.error.issues[0]?.message ?? "Prix invalide" };
  if (shipping.office === null) return { ok: true, data: { home: home.data, office: null } };
  const office = shippingPrice.safeParse(shipping.office, { errorMap: frenchErrorMap });
  if (!office.success) return { ok: false, field: "shippingOffice", error: office.error.issues[0]?.message ?? "Prix invalide" };
  return { ok: true, data: { home: home.data, office: office.data } };
}

export async function createSiteForUser(
  user: { id: string; name: string | null; email: string },
  input: {
    name: string;
    subdomain: string;
    templateId?: string;
    aiTrainingConsent?: boolean;
    /** Landing page (un produit) ou boutique (catalogue, panier, pages À propos, Contact, Conditions). */
    type?: "LANDING" | "STORE";
    /** Langue du site et de sa page (fr par défaut) : le modèle est pris dans cette langue. */
    locale?: PageLang;
    /** Assistant : téléphone de la boutique, mis dans le pied de page. */
    phone?: string;
    /** Assistant : produit de la page, créé avec le site (null : plus tard). */
    product?: StarterProduct | null;
    /** Assistant : un prix de livraison pour toutes les wilayas (null : plus tard). */
    shipping?: StarterShipping | null;
  },
): Promise<CreateResult> {
  const name = input.name.trim();
  if (!name) return { ok: false, field: "name", error: "Donnez un nom à votre site" };
  if (name.length > 60) return { ok: false, field: "name", error: "60 caractères maximum" };

  // Le modèle arrive du formulaire : seul un modèle du registre est accepté.
  // Un modèle personnel (« perso:<id> ») n'est accepté que s'il appartient au vendeur.
  const templateId = input.templateId ?? "landing-fr";
  const locale: PageLang = isPageLang(input.locale) ? input.locale : "fr";
  const siteType = input.type === "STORE" ? "STORE" : "LANDING";
  const builtIn = templateById(templateId);
  const source = templateId.startsWith("perso:") ? await customTemplateForUser(user.id, templateId.slice(6)) : builtIn ? templateData(builtIn, locale) : null;
  if (!source) return { ok: false, field: "template", error: "Choisissez un modèle" };

  const subdomain = input.subdomain.trim();
  const subdomainError = validateSubdomain(subdomain);
  if (subdomainError) return { ok: false, field: "subdomain", error: subdomainError };

  const phone = phoneSchema.safeParse(input.phone ?? "");
  if (!phone.success) return { ok: false, field: "phone", error: "Numéro de téléphone invalide" };

  const product = input.product ? parseProduct(input.product) : null;
  if (product && !product.ok) return product;
  const shipping = input.shipping ? parseShipping(input.shipping) : null;
  if (shipping && !shipping.ok) return shipping;

  let created: { ok: true; siteId: string; pageId: string };
  try {
    created = await prisma.$transaction(async (tx) => {
      // upsert : un seul tenant par utilisateur (Tenant.ownerUserId unique).
      const tenant = await tx.tenant.upsert({
        where: { ownerUserId: user.id },
        // Accord pour l'IA : la case du formulaire (cochée d'après l'accord déjà donné)
        // le donne ou le retire ; non transmise, rien ne change.
        update:
          input.aiTrainingConsent === true
            ? { aiTrainingConsent: true, aiTrainingConsentAt: new Date() }
            : input.aiTrainingConsent === false
              ? { aiTrainingConsent: false, aiTrainingConsentAt: null }
              : {},
        create: {
          ownerUserId: user.id,
          name: user.name ?? user.email,
          ...(input.aiTrainingConsent ? { aiTrainingConsent: true, aiTrainingConsentAt: new Date() } : {}),
        },
      });

      const site = await tx.site.create({
        data: { tenantId: tenant.id, type: siteType, name, subdomain, theme: {}, locale },
      });

      const draft = pageFromData(source, name) as { root?: { props?: Record<string, unknown> }; content?: { type: string; props: Record<string, unknown> }[] };
      if (phone.data) for (const block of draft.content ?? []) if (block.type === "Footer") block.props.phone = phone.data;
      if (product?.ok) {
        const created = await tx.product.create({ data: { ...product.data, tenant: { connect: { id: tenant.id } } }, select: { id: true } });
        draft.root = { ...draft.root, props: { ...draft.root?.props, productId: created.id } };
      }
      if (shipping?.ok) {
        await tx.shippingRate.createMany({
          data: WILAYAS.map((w) => ({ siteId: site.id, wilayaCode: w.code, home: shipping.data.home, office: shipping.data.office })),
        });
      }

      const page = await tx.page.create({
        data: { siteId: site.id, slug: "", title: name, draft: draft as Prisma.InputJsonValue },
      });

      return { ok: true as const, siteId: site.id, pageId: page.id };
    });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return { ok: false, field: "subdomain", error: "Ce sous-domaine est déjà pris" };
    }
    throw error;
  }

  // Boutique : les pages liées par le menu du modèle, avec l'en-tête et le pied de page
  // de l'accueil. Une page qui échouerait n'empêche pas d'ouvrir le site.
  if (siteType === "STORE") {
    for (const page of STORE_PAGES[locale]) {
      await createSitePageForUser(user.id, created.siteId, page);
    }
  }
  return created;
}
