"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { assertDashboardHost } from "@/lib/dashboard-host";
import { env } from "@/lib/env";
import { createSiteForUser, type CreateSiteField, type StarterProduct, type StarterShipping } from "@/lib/site-create";

export type CreateSiteState = { field?: CreateSiteField; error?: string };

/** Nombre saisi (espaces et points de milliers permis) ; NaN si la case n'est pas un nombre entier. */
function amount(value: FormDataEntryValue | null): number {
  const text = String(value ?? "").replace(/[\s. ]/g, "");
  return /^\d+$/.test(text) ? Number(text) : Number.NaN;
}

function optionalAmount(value: FormDataEntryValue | null): number | null {
  return String(value ?? "").trim() === "" ? null : amount(value);
}

function starterProduct(formData: FormData): StarterProduct | null {
  if (formData.get("productMode") !== "now") return null;
  let image: StarterProduct["image"] = null;
  try {
    const raw = String(formData.get("productImage") ?? "");
    image = raw ? (JSON.parse(raw) as StarterProduct["image"]) : null;
  } catch {
    image = null;
  }
  return {
    name: String(formData.get("productName") ?? ""),
    price: amount(formData.get("price")),
    comparePrice: optionalAmount(formData.get("comparePrice")),
    stock: amount(formData.get("stock")),
    image,
  };
}

function starterShipping(formData: FormData): StarterShipping | null {
  if (formData.get("shippingMode") !== "now") return null;
  return { home: amount(formData.get("shippingHome")), office: optionalAmount(formData.get("shippingOffice")) };
}

export async function createSite(_previous: CreateSiteState, formData: FormData): Promise<CreateSiteState> {
  // Seconde barrière derrière proxy.ts : jamais d'action vendeur depuis un site.
  assertDashboardHost((await headers()).get("host"), env.DASHBOARD_HOST);
  const session = await auth();
  if (!session?.user) redirect("/login");

  const result = await createSiteForUser(
    { id: session.user.id, name: session.user.name ?? null, email: session.user.email },
    {
      name: String(formData.get("name") ?? ""),
      subdomain: String(formData.get("subdomain") ?? ""),
      phone: String(formData.get("phone") ?? ""),
      locale: formData.get("locale") === "ar" ? "ar" : "fr",
      type: formData.get("siteType") === "STORE" ? "STORE" : "LANDING",
      templateId: String(formData.get("template") ?? ""),
      // Case cochée (« on ») : accord donné ; décochée : accord retiré (lib/site-create.ts).
      aiTrainingConsent: formData.get("aiTrainingConsent") === "on",
      product: starterProduct(formData),
      shipping: starterShipping(formData),
    },
  );
  if (!result.ok) return { field: result.field, error: result.error };

  redirect(`/edit/${result.pageId}`);
}
