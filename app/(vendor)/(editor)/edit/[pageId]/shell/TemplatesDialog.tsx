"use client";

// Fenêtre « Modèles » de l'éditeur : appliquer un modèle Flowmerce (recherche et type)
// ou un des siens à la page (après confirmation ; Ctrl+Z revient en arrière),
// enregistrer la page comme modèle personnel (description, type, consentement IA
// facultatif et décoché), supprimer un modèle personnel.

import { useGetPuck, type Data } from "@puckeditor/core";
import { Check, ExternalLink, Loader2, Save, Search, Trash2, X } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { BTN_GHOST, BTN_PRIMARY, FIELD, FIELD_ERROR, FOCUS, HINT, LABEL } from "@/components/dashboard/ui";
import { ConsentCheckbox } from "@/components/templates/ConsentCheckbox";
import { TemplatePreview } from "@/components/templates/TemplatePreview";
import { deleteTemplate, listTemplates, loadTemplate, saveAsTemplate, type TemplateCardData, type TemplatesState } from "../actions";
import { applyTemplate } from "./apply-template";

type Props = { open: boolean; siteName: string; onClose: () => void };

const CATEGORIES = ["Mode", "Chaussures", "Beauté", "Bijoux & montres", "Maison", "Électronique", "Alimentation", "Sport", "Autre"];

export function TemplatesDialog({ open, siteName, onClose }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const getPuck = useGetPuck();
  const [state, setState] = useState<TemplatesState | null>(null);
  const [error, setError] = useState("");
  const [confirming, setConfirming] = useState<TemplateCardData | null>(null);
  const [busy, setBusy] = useState(false);

  const refresh = async () => {
    const result = await listTemplates().catch(() => ({ ok: false as const, error: "Le serveur ne répond pas. Réessayez." }));
    if (result.ok) setState(result.state);
    else setError(result.error);
  };

  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    if (open && !element.open) {
      setError("");
      setConfirming(null);
      element.showModal();
      void refresh();
    }
    if (!open && element.open) element.close();
  }, [open]);

  const apply = async (card: TemplateCardData) => {
    setBusy(true);
    setError("");
    const lang = (getPuck().appState.data.root?.props as { lang?: unknown } | undefined)?.lang;
    const result = await loadTemplate(card.ref, lang).catch(() => ({ ok: false as const, error: "Le serveur ne répond pas. Réessayez." }));
    setBusy(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    const { appState, dispatch } = getPuck();
    // recordHistory : Puck ne garde pas setData dans l'historique par défaut ; sans lui,
    // Ctrl+Z ne rendrait pas la page d'avant, contrairement à ce qu'annonce la confirmation.
    dispatch({ type: "setData", data: applyTemplate(appState.data, result.data, siteName) as Data, recordHistory: true });
    dispatch({ type: "setUi", ui: { itemSelector: null } });
    onClose();
  };

  const remove = async (card: TemplateCardData) => {
    if (!window.confirm(`Supprimer le modèle « ${card.name} » ? Les pages déjà créées avec lui ne changent pas.`)) return;
    setError("");
    const result = await deleteTemplate(card.ref).catch(() => ({ ok: false }));
    if (!result.ok) {
      setError("La suppression n'a pas abouti. Réessayez.");
      return;
    }
    await refresh();
  };

  return (
    <dialog
      ref={dialog}
      aria-labelledby="templates-title"
      onClose={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      className="m-auto max-h-[90vh] w-[min(920px,calc(100vw-32px))] overflow-hidden rounded-card border border-line bg-surface p-0 shadow-2xl backdrop:bg-ink/40"
    >
      <div className="flex max-h-[90vh] flex-col">
        <div className="flex items-center justify-between border-b border-line px-5 py-4">
          <h2 id="templates-title" className="text-[16px] font-bold text-ink">
            Modèles
          </h2>
          <button type="button" aria-label="Fermer" title="Fermer" onClick={onClose} className={`rounded-control p-1.5 text-body hover:text-ink ${FOCUS}`}>
            <X size={18} aria-hidden />
          </button>
        </div>

        <div className="flex flex-col gap-6 overflow-y-auto p-5">
          {error && (
            <p role="alert" className={FIELD_ERROR}>
              {error}
            </p>
          )}

          {confirming ? (
            <div role="alertdialog" aria-labelledby="confirm-title" aria-describedby="confirm-text" className="flex flex-col gap-4 rounded-card border border-line bg-page p-5">
              <p id="confirm-title" className="text-[15px] font-bold text-ink">
                Appliquer « {confirming.name} » ?
              </p>
              <p id="confirm-text" className="text-[14px] text-body">
                Votre page actuelle sera remplacée. Vous pourrez revenir en arrière avec Ctrl+Z. Le produit choisi, la langue et le nom de votre
                boutique sont gardés.
              </p>
              <div className="flex gap-2">
                <button type="button" className={BTN_PRIMARY} disabled={busy} autoFocus onClick={() => void apply(confirming)}>
                  {busy && <Loader2 size={15} className="animate-spin" aria-hidden />}
                  Remplacer la page
                </button>
                <button type="button" className={BTN_GHOST} disabled={busy} onClick={() => setConfirming(null)}>
                  Annuler
                </button>
              </div>
            </div>
          ) : !state ? (
            <p className="flex items-center gap-2 text-[14px] text-body">
              <Loader2 size={15} className="animate-spin" aria-hidden /> Chargement des modèles…
            </p>
          ) : (
            <>
              <FlowmerceTemplates cards={state.flowmerce} onPick={setConfirming} />
              <section aria-labelledby="mine-title" className="flex flex-col gap-3">
                <h3 id="mine-title" className="text-[13px] font-bold tracking-wide text-faint uppercase">
                  Mes modèles
                </h3>
                {state.mine.length === 0 ? (
                  <p className="text-[14px] text-body">Enregistrez votre page comme modèle pour la réutiliser sur un autre site.</p>
                ) : (
                  <CardGrid cards={state.mine} onPick={setConfirming} onDelete={(card) => void remove(card)} />
                )}
                <SaveForm onSaved={refresh} />
              </section>
              <a href="/parametres/donnees-ia" target="_blank" rel="noopener noreferrer" className={`inline-flex items-center gap-1.5 self-start text-[13px] font-semibold text-brand-ink hover:underline ${FOCUS}`}>
                Gérer le consentement IA de mes modèles
                <ExternalLink size={13} aria-hidden />
              </a>
            </>
          )}
        </div>
      </div>
    </dialog>
  );
}

const fold = (value: string) => value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

function FlowmerceTemplates({ cards, onPick }: { cards: TemplateCardData[]; onPick: (card: TemplateCardData) => void }) {
  const [type, setType] = useState<"LANDING" | "STORE">("LANDING");
  const [query, setQuery] = useState("");
  const q = fold(query.trim());
  const shown = cards.filter((card) => card.siteType === type && (q === "" || fold(`${card.name} ${card.category}`).includes(q)));
  return (
    <section className="flex flex-col gap-3">
      <h3 className="text-[13px] font-bold tracking-wide text-faint uppercase">Modèles Flowmerce</h3>
      <div className="flex flex-wrap items-center gap-2">
        <div role="radiogroup" aria-label="Type de site" className="flex gap-1 rounded-control border border-line p-1">
          {(["LANDING", "STORE"] as const).map((value) => (
            <button
              key={value}
              type="button"
              role="radio"
              aria-checked={type === value}
              onClick={() => setType(value)}
              className={`rounded-control px-3 py-1.5 text-[13px] font-semibold ${FOCUS} ${type === value ? "bg-brand-soft text-brand-ink" : "text-body"}`}
            >
              {value === "LANDING" ? "Landing pages" : "Boutiques"}
            </button>
          ))}
        </div>
        <label className="relative min-w-48 flex-1">
          <span className="sr-only">Rechercher un modèle</span>
          <Search size={15} aria-hidden className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-faint" />
          <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Secteur ou nom" className={`${FIELD} ps-9`} />
        </label>
        <span className="text-[12px] text-body" aria-live="polite">
          {shown.length} modèle{shown.length > 1 ? "s" : ""}
        </span>
      </div>
      <CardGrid cards={shown} onPick={onPick} />
    </section>
  );
}

function CardGrid({ cards, onPick, onDelete }: { cards: TemplateCardData[]; onPick: (card: TemplateCardData) => void; onDelete?: (card: TemplateCardData) => void }) {
  return (
    <ul className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">
      {cards.map((card) => (
        <li key={card.ref} className="relative">
          <button
            type="button"
            onClick={() => onPick(card)}
            className={`group flex h-full w-full flex-col overflow-hidden rounded-card border-2 border-line bg-surface text-start transition-colors hover:border-brand/50 ${FOCUS}`}
          >
            <span className="relative block aspect-[4/5] overflow-hidden bg-page">
              <TemplatePreview preview={card.preview} cover={card.cover} />
            </span>
            <span className="flex flex-col gap-0.5 p-3">
              <span className="text-[11px] font-bold tracking-wide text-brand-ink uppercase">{card.category}</span>
              <span className="text-[14px] font-bold text-ink">{card.name}</span>
            </span>
          </button>
          {onDelete && (
            <button
              type="button"
              aria-label={`Supprimer le modèle ${card.name}`}
              title="Supprimer ce modèle"
              onClick={() => onDelete(card)}
              className={`absolute end-2 top-2 rounded-full bg-white/95 p-1.5 text-red-700 shadow hover:bg-white ${FOCUS}`}
            >
              <Trash2 size={15} aria-hidden />
            </button>
          )}
        </li>
      ))}
    </ul>
  );
}

function SaveForm({ onSaved }: { onSaved: () => Promise<void> }) {
  const getPuck = useGetPuck();
  const id = useId();
  const [name, setName] = useState("");
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [description, setDescription] = useState("");
  const [siteType, setSiteType] = useState<"LANDING" | "STORE">("LANDING");
  // Jamais cochée d'avance : l'accord se donne modèle par modèle.
  const [aiConsent, setAiConsent] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const [pending, setPending] = useState(false);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setPending(true);
    setError("");
    setSaved(false);
    const result = await saveAsTemplate(name, category, getPuck().appState.data, { description, siteType, aiConsent }).catch(() => ({ ok: false as const, error: "Le serveur ne répond pas. Réessayez." }));
    setPending(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setName("");
    setDescription("");
    setAiConsent(false);
    setSaved(true);
    await onSaved();
  };

  return (
    <form onSubmit={(e) => void submit(e)} className="flex flex-col gap-3 rounded-card border border-line bg-page p-4" noValidate>
      <p className="text-[14px] font-bold text-ink">Enregistrer cette page comme modèle</p>
      <div className="grid gap-3 sm:grid-cols-[1fr_220px_auto] sm:items-end">
        <div>
          <label htmlFor={`${id}-name`} className={LABEL}>
            Nom du modèle
          </label>
          <input
            id={`${id}-name`}
            value={name}
            maxLength={60}
            onChange={(e) => setName(e.target.value)}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? `${id}-error` : undefined}
            className={FIELD}
            placeholder="Ma vitrine d'été"
          />
        </div>
        <div>
          <label htmlFor={`${id}-category`} className={LABEL}>
            Catégorie
          </label>
          <select id={`${id}-category`} value={category} onChange={(e) => setCategory(e.target.value)} className={FIELD}>
            {CATEGORIES.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </div>
        <button type="submit" disabled={pending} className={BTN_PRIMARY}>
          {pending ? <Loader2 size={15} className="animate-spin" aria-hidden /> : <Save size={15} aria-hidden />}
          Enregistrer
        </button>
      </div>
      <div className="grid gap-3 sm:grid-cols-[1fr_auto]">
        <div>
          <label htmlFor={`${id}-description`} className={LABEL}>
            Description (facultatif)
          </label>
          <textarea id={`${id}-description`} value={description} maxLength={300} rows={2} onChange={(e) => setDescription(e.target.value)} className={FIELD} placeholder="Couleurs, style, pour quel produit…" />
        </div>
        <fieldset className="m-0 border-0 p-0">
          <legend className={LABEL}>Type</legend>
          <div className="flex flex-col gap-1.5 text-[14px] text-ink">
            {(["LANDING", "STORE"] as const).map((value) => (
              <label key={value} className="flex items-center gap-2">
                <input type="radio" name={`${id}-type`} checked={siteType === value} onChange={() => setSiteType(value)} className="accent-brand" />
                {value === "LANDING" ? "Landing page" : "Boutique"}
              </label>
            ))}
          </div>
        </fieldset>
      </div>
      <ConsentCheckbox checked={aiConsent} onChange={setAiConsent} disabled={pending} />
      {error && (
        <p id={`${id}-error`} role="alert" className={FIELD_ERROR}>
          {error}
        </p>
      )}
      {saved && (
        <p role="status" className="flex items-center gap-1.5 text-[13px] font-medium text-risk-low">
          <Check size={14} aria-hidden /> Modèle enregistré : il apparaît dans « Mes modèles » et à la création d&apos;un site.
        </p>
      )}
    </form>
  );
}
