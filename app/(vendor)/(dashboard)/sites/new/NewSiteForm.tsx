"use client";

// Assistant « Créer un site » : boutique → modèle → produit → livraison, puis
// ouverture de l'éditeur. Un seul formulaire : les étapes masquées restent envoyées.
// Produit et livraison sont facultatifs (« Plus tard »). Champs écrits comme le
// formulaire « Créer une clé » de flowmerce-web-app (libellé au-dessus, aide et
// erreur en dessous).

import { useActionState, useState, type ReactNode } from "react";
import { ArrowLeft, ArrowRight, Check, Loader2 } from "lucide-react";
import { BTN_GHOST, BTN_PRIMARY, FIELD, FIELD_ERROR, FOCUS, HINT, LABEL } from "@/components/dashboard/ui";
import { ImageUploader } from "@/components/media/ImageUploader";
import { ConsentCheckbox } from "@/components/templates/ConsentCheckbox";
import { TemplatePreview, type TemplateCover } from "@/components/templates/TemplatePreview";
import type { MediaValue } from "@/blocks/shared";
import { siteUrl } from "@/lib/host";
import type { CreateSiteField } from "@/lib/site-create";
import { slugifySubdomain } from "@/lib/subdomain";
import { createSite, type CreateSiteState } from "./actions";
import { LAST_STEP, stepBlocker, stepOfField, STEPS } from "./wizard-steps";

/** Ce que le formulaire montre d'un modèle (sans son contenu). */
export type TemplateCard = { id: string; name: string; category: string; description: string; preview: string | null; cover?: TemplateCover; siteType?: "LANDING" | "STORE" };

type Props = {
  rootDomain: string;
  protocol: "http" | "https";
  port?: string;
  templates: TemplateCard[];
  initialTemplateId?: string;
  initialSiteType?: "LANDING" | "STORE";
};

type Mode = "now" | "later";

const SITE_TYPES = [
  { value: "LANDING", label: "Landing page", hint: "Un produit, la commande sur la page." },
  { value: "STORE", label: "Boutique", hint: "Plusieurs produits, un catalogue et un panier." },
] as const;

/** Modèles proposés selon le type : le modèle « Boutique » pour une boutique, les autres pour une landing page. */
const fitsType = (template: TemplateCard, type: "LANDING" | "STORE") => (template.siteType ?? "LANDING") === type;

const LOCALES = [
  { value: "fr", label: "Français" },
  { value: "ar", label: "العربية" },
] as const;

const NUMBER = { inputMode: "numeric" as const, autoComplete: "off", pattern: "[0-9 ]*" };

export function NewSiteForm({ rootDomain, protocol, port, templates, initialTemplateId, initialSiteType }: Props) {
  const [state, action, pending] = useActionState<CreateSiteState, FormData>(createSite, {});
  const [step, setStep] = useState(0);
  const [blocker, setBlocker] = useState("");
  const [blockerAt, setBlockerAt] = useState<"top" | "bottom">("bottom");
  const [name, setName] = useState("");
  const [subdomain, setSubdomain] = useState("");
  // Le sous-domaine suit le nom tant que le vendeur ne l'a pas modifié lui-même.
  const [subdomainEdited, setSubdomainEdited] = useState(false);
  const [locale, setLocale] = useState<"fr" | "ar">("fr");
  const [siteType, setSiteType] = useState<"LANDING" | "STORE">(initialSiteType ?? "LANDING");
  const [templateQuery, setTemplateQuery] = useState("");
  const [templateId, setTemplateId] = useState(initialTemplateId ?? templates[0]?.id ?? "");
  // Le modèle choisi d'abord, puis les autres du même type, filtrés par la recherche.
  const folded = templateQuery.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
  const shownTemplates = templates
    .filter((template) => fitsType(template, siteType))
    .filter((template) => template.id === templateId || folded === "" || `${template.name} ${template.category}`.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().includes(folded))
    .sort((a, b) => Number(b.id === templateId) - Number(a.id === templateId));
  const [productMode, setProductMode] = useState<Mode>("now");
  const [photo, setPhoto] = useState<MediaValue[]>([]);
  const [shippingMode, setShippingMode] = useState<Mode>("now");
  // Jamais cochée d'avance : le vendeur choisit.
  const [aiConsent, setAiConsent] = useState(false);

  // Erreur renvoyée par le serveur : retour à l'étape du champ en cause.
  const [shownState, setShownState] = useState(state);
  if (state !== shownState) {
    setShownState(state);
    if (state.error) setStep(stepOfField(state.field));
  }

  const errorOf = (field: CreateSiteField) => (state.field === field ? state.error : undefined);
  const address = siteUrl(subdomain || "votre-boutique", { rootDomain, protocol, port }).replace(/^https?:\/\//, "");

  const next = (where: "top" | "bottom") => {
    const reason = stepBlocker(step, { name, subdomain });
    setBlocker(reason ?? "");
    setBlockerAt(where);
    if (!reason) setStep((current) => Math.min(current + 1, LAST_STEP));
  };

  // Mêmes boutons en haut et en bas : pas besoin de descendre sous la liste des modèles.
  const actions = (where: "top" | "bottom") => (
    <div className={`flex flex-wrap items-center justify-between gap-3 ${where === "top" ? "border-b border-line pb-5" : "border-t border-line pt-5"}`}>
      {step > 0 ? (
        <button type="button" className={BTN_GHOST} disabled={pending} onClick={() => setStep(step - 1)}>
          <ArrowLeft size={15} aria-hidden />
          Retour
        </button>
      ) : (
        <span />
      )}
      {/* Clés distinctes : sans elles, React changerait le même bouton en bouton
          d'envoi pendant le clic sur « Continuer », et le formulaire partirait. */}
      {step < LAST_STEP ? (
        <button key={`next-${where}`} type="button" className={BTN_PRIMARY} onClick={() => next(where)}>
          Continuer
          <ArrowRight size={15} aria-hidden />
        </button>
      ) : (
        <button key={`submit-${where}`} type="submit" disabled={pending} className={BTN_PRIMARY}>
          {pending && <Loader2 size={15} className="animate-spin" aria-hidden />}
          {pending ? "Création" : "Créer mon site"}
        </button>
      )}
    </div>
  );

  // Ce qui manque pour continuer, à côté du bouton utilisé.
  const blockerAlert = (where: "top" | "bottom") =>
    blocker && blockerAt === where ? (
      <p role="alert" className={FIELD_ERROR}>
        {blocker}
      </p>
    ) : null;

  return (
    <form action={action} className="flex flex-col gap-6" noValidate>
      <ol className="m-0 grid list-none grid-cols-4 gap-2 p-0" aria-label="Étapes de la création">
        {STEPS.map((item, index) => {
          const done = index < step;
          const current = index === step;
          return (
            <li key={item.id} aria-current={current ? "step" : undefined} className="flex flex-col gap-1.5">
              <span className={`h-1.5 rounded-full ${done || current ? "bg-brand" : "bg-line"}`} />
              <span className={`flex items-center gap-1 text-[12px] font-semibold ${current ? "text-ink" : "text-faint"}`}>
                {done && <Check size={12} aria-hidden />}
                {index + 1}. {item.label}
              </span>
            </li>
          );
        })}
      </ol>

      {actions("top")}
      {blockerAlert("top")}

      {/* 1. Boutique */}
      <StepPanel shown={step === 0} title="Votre boutique" hint="Le nom s'affiche dans le pied de page et l'onglet du navigateur.">
        <div>
          <label htmlFor="site-name" className={LABEL}>
            Nom du site
          </label>
          <input
            id="site-name"
            name="name"
            type="text"
            required
            maxLength={60}
            autoFocus
            disabled={pending}
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              if (!subdomainEdited) setSubdomain(slugifySubdomain(e.target.value));
            }}
            aria-invalid={errorOf("name") ? true : undefined}
            aria-describedby={errorOf("name") ? "site-name-error" : undefined}
            className={FIELD}
          />
          <FieldError id="site-name-error" message={errorOf("name")} />
        </div>
        <div>
          <label htmlFor="site-subdomain" className={LABEL}>
            Sous-domaine
          </label>
          <input
            id="site-subdomain"
            name="subdomain"
            type="text"
            required
            maxLength={63}
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            disabled={pending}
            value={subdomain}
            onChange={(e) => {
              setSubdomainEdited(true);
              setSubdomain(e.target.value.toLowerCase());
            }}
            aria-invalid={errorOf("subdomain") ? true : undefined}
            aria-describedby={errorOf("subdomain") ? "site-subdomain-hint site-subdomain-error" : "site-subdomain-hint"}
            className={FIELD}
          />
          <p id="site-subdomain-hint" className={HINT}>
            Adresse du site : <span className="font-semibold text-body">{address}</span>
          </p>
          <FieldError id="site-subdomain-error" message={errorOf("subdomain")} />
        </div>
        <fieldset className="m-0 border-0 p-0">
          <legend className={LABEL}>Type de site</legend>
          <input type="hidden" name="siteType" value={siteType} />
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {SITE_TYPES.map((option) => (
              <label
                key={option.value}
                className={`flex cursor-pointer flex-col gap-0.5 rounded-card border-2 p-3 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-brand ${
                  siteType === option.value ? "border-brand bg-brand-soft" : "border-line hover:border-brand/40"
                }`}
              >
                <input
                  type="radio"
                  name="site-type-choice"
                  checked={siteType === option.value}
                  disabled={pending}
                  onChange={() => {
                    setSiteType(option.value);
                    // Le modèle suit le type : « Boutique » pour une boutique, le premier des autres sinon.
                    const first = templates.find((template) => fitsType(template, option.value));
                    if (first && !fitsType(templates.find((t) => t.id === templateId) ?? first, option.value)) setTemplateId(first.id);
                  }}
                  className="sr-only"
                />
                <span className="text-[14px] font-bold text-ink">{option.label}</span>
                <span className="text-[12px] text-body">{option.hint}</span>
              </label>
            ))}
          </div>
        </fieldset>
        <fieldset className="m-0 border-0 p-0" aria-describedby="site-locale-hint">
          <legend className={LABEL}>Langue du site</legend>
          <div className="flex flex-wrap gap-2">
            {LOCALES.map((option) => (
              <label
                key={option.value}
                className={`flex cursor-pointer items-center gap-2 rounded-control border px-3 py-2 text-[14px] font-semibold has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-brand ${
                  locale === option.value ? "border-brand bg-brand-soft text-brand-ink" : "border-line text-ink"
                }`}
              >
                <input type="radio" name="locale" value={option.value} checked={locale === option.value} disabled={pending} onChange={() => setLocale(option.value)} className="accent-brand" />
                <span lang={option.value}>{option.label}</span>
              </label>
            ))}
          </div>
          <p id="site-locale-hint" className={HINT}>
            Les textes du modèle et tout ce que voit l&apos;acheteur seront dans cette langue. Votre espace vendeur reste en français.
          </p>
        </fieldset>
        <div>
          <label htmlFor="site-phone" className={LABEL}>
            Téléphone de la boutique
          </label>
          <input
            id="site-phone"
            name="phone"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            maxLength={25}
            placeholder="05 55 12 34 56"
            disabled={pending}
            aria-invalid={errorOf("phone") ? true : undefined}
            aria-describedby={errorOf("phone") ? "site-phone-hint site-phone-error" : "site-phone-hint"}
            className={FIELD}
          />
          <p id="site-phone-hint" className={HINT}>
            Facultatif. Affiché dans le pied de page : vos clients peuvent vous appeler avant de commander.
          </p>
          <FieldError id="site-phone-error" message={errorOf("phone")} />
        </div>
      </StepPanel>

      {/* 2. Modèle */}
      <StepPanel shown={step === 1} title="Modèle" hint="Un point de départ complet : vous changerez textes, photos et couleurs dans l'éditeur.">
        <div className="flex flex-wrap items-end gap-3">
          <div className="min-w-56 flex-1">
            <label htmlFor="site-template-search" className={LABEL}>
              Rechercher un modèle
            </label>
            <input id="site-template-search" type="search" value={templateQuery} onChange={(e) => setTemplateQuery(e.target.value)} placeholder="Parfum, mode, électronique…" className={FIELD} />
          </div>
          <a href="/modeles" target="_blank" rel="noopener noreferrer" className={BTN_GHOST}>
            Voir la galerie et les aperçus
          </a>
        </div>
        <fieldset aria-describedby={errorOf("template") ? "site-template-error" : undefined} className="m-0 border-0 p-0">
          <legend className="sr-only">Modèle</legend>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {shownTemplates.map((template) => {
              const checked = template.id === templateId;
              return (
                <label
                  key={template.id}
                  className={`group flex cursor-pointer flex-col overflow-hidden rounded-card border-2 bg-surface transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-brand ${
                    checked ? "border-brand" : "border-line hover:border-brand/40"
                  }`}
                >
                  <input
                    type="radio"
                    name="template"
                    value={template.id}
                    checked={checked}
                    disabled={pending}
                    onChange={() => setTemplateId(template.id)}
                    className="sr-only"
                  />
                  <span className="relative block aspect-[4/5] overflow-hidden bg-page">
                    <TemplatePreview preview={template.preview} cover={template.cover} />
                    {checked && (
                      <span aria-hidden className="absolute end-2 top-2 flex size-6 items-center justify-center rounded-full bg-brand text-on-brand shadow">
                        <Check size={14} strokeWidth={3} />
                      </span>
                    )}
                  </span>
                  <span className="flex flex-col gap-0.5 p-3">
                    <span className="text-[11px] font-bold tracking-wide text-brand-ink uppercase">{template.category}</span>
                    <span className="text-[14px] font-bold text-ink">{template.name}</span>
                    <span className="text-[12px] leading-snug text-body">{template.description}</span>
                  </span>
                </label>
              );
            })}
          </div>
          <FieldError id="site-template-error" message={errorOf("template")} />
        </fieldset>
      </StepPanel>

      {/* 3. Produit */}
      <StepPanel
        shown={step === 2}
        title={siteType === "STORE" ? "Votre premier produit" : "Votre produit"}
        hint={
          siteType === "STORE"
            ? "Le premier produit de votre catalogue. Vous ajouterez les autres, leurs options et leurs photos dans Produits."
            : "Le produit que la page va vendre. Vous ajouterez options (tailles, couleurs) et autres photos dans Produits."
        }
      >
        <input type="hidden" name="productMode" value={productMode} />
        <ModeChoice name="product" value={productMode} onChange={setProductMode} now="Je l'ajoute maintenant" later="Plus tard" disabled={pending} />
        {productMode === "now" && (
          <div className="flex flex-col gap-4">
            <div>
              <label htmlFor="product-name" className={LABEL}>
                Nom du produit
              </label>
              <input id="product-name" name="productName" maxLength={120} disabled={pending} className={FIELD} aria-invalid={errorOf("productName") ? true : undefined} aria-describedby={errorOf("productName") ? "product-name-error" : undefined} />
              <FieldError id="product-name-error" message={errorOf("productName")} />
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <NumberField id="product-price" name="price" label="Prix (DA)" error={errorOf("price")} disabled={pending} />
              <NumberField id="product-compare" name="comparePrice" label="Prix barré (DA)" hint="Facultatif : l'ancien prix." error={errorOf("comparePrice")} disabled={pending} />
              <NumberField id="product-stock" name="stock" label="Quantité en stock" defaultValue="100" error={errorOf("stock")} disabled={pending} />
            </div>
            <div>
              <p className={LABEL}>Photo principale</p>
              <ImageUploader id="product-photo" value={photo} onChange={setPhoto} max={1} disabled={pending} />
              <input type="hidden" name="productImage" value={photo[0] ? JSON.stringify(photo[0]) : ""} />
            </div>
          </div>
        )}
      </StepPanel>

      {/* 4. Livraison */}
      <StepPanel shown={step === 3} title="Livraison" hint="Un prix pour toutes les wilayas pour commencer. Vous l'ajusterez wilaya par wilaya dans Livraison.">
        <input type="hidden" name="shippingMode" value={shippingMode} />
        <ModeChoice name="shipping" value={shippingMode} onChange={setShippingMode} now="Je règle un prix maintenant" later="Plus tard" disabled={pending} />
        {shippingMode === "now" && (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <NumberField id="shipping-home" name="shippingHome" label="Livraison à domicile (DA)" defaultValue="600" error={errorOf("shippingHome")} disabled={pending} />
            <NumberField
              id="shipping-office"
              name="shippingOffice"
              label="Livraison au bureau (DA)"
              defaultValue="400"
              hint="Vide : livraison au bureau non proposée."
              error={errorOf("shippingOffice")}
              disabled={pending}
            />
          </div>
        )}
        {shippingMode === "later" && (
          <p className={HINT}>Sans prix de livraison, le formulaire de commande ne peut pas être envoyé : pensez à les régler avant de publier.</p>
        )}

        <ConsentCheckbox checked={aiConsent} onChange={setAiConsent} disabled={pending} name="aiConsent" />

      </StepPanel>

      {state.error && !state.field && (
        <p role="alert" className={FIELD_ERROR}>
          {state.error}
        </p>
      )}
      {blockerAlert("bottom")}
      {actions("bottom")}
    </form>
  );
}

function StepPanel({ shown, title, hint, children }: { shown: boolean; title: string; hint: string; children: ReactNode }) {
  return (
    <section hidden={!shown} className="flex flex-col gap-5">
      <div>
        <h2 className="text-[16px] font-bold text-ink">{title}</h2>
        <p className={HINT}>{hint}</p>
      </div>
      {children}
    </section>
  );
}

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return (
    <p id={id} role="alert" className={FIELD_ERROR}>
      {message}
    </p>
  );
}

function NumberField({
  id,
  name,
  label,
  hint,
  error,
  defaultValue,
  disabled,
}: {
  id: string;
  name: string;
  label: string;
  hint?: string;
  error?: string;
  defaultValue?: string;
  disabled?: boolean;
}) {
  const described = [hint ? `${id}-hint` : "", error ? `${id}-error` : ""].filter(Boolean).join(" ") || undefined;
  return (
    <div>
      <label htmlFor={id} className={LABEL}>
        {label}
      </label>
      <input id={id} name={name} defaultValue={defaultValue} disabled={disabled} className={FIELD} aria-invalid={error ? true : undefined} aria-describedby={described} {...NUMBER} />
      {hint && (
        <p id={`${id}-hint`} className={HINT}>
          {hint}
        </p>
      )}
      <FieldError id={`${id}-error`} message={error} />
    </div>
  );
}

function ModeChoice({
  name,
  value,
  onChange,
  now,
  later,
  disabled,
}: {
  name: string;
  value: Mode;
  onChange: (mode: Mode) => void;
  now: string;
  later: string;
  disabled?: boolean;
}) {
  return (
    <div role="radiogroup" className="flex flex-wrap gap-2">
      {(["now", "later"] as const).map((mode) => (
        <label
          key={mode}
          className={`flex cursor-pointer items-center gap-2 rounded-control border px-3 py-2 text-[13px] font-semibold has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-brand ${
            value === mode ? "border-brand bg-brand-soft text-brand-ink" : "border-line text-ink"
          } ${FOCUS}`}
        >
          <input type="radio" name={`${name}-mode`} checked={value === mode} disabled={disabled} onChange={() => onChange(mode)} className="accent-brand" />
          {mode === "now" ? now : later}
        </label>
      ))}
    </div>
  );
}
