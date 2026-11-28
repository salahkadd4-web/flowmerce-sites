"use client";

// Liste des modèles personnels : aperçu, modification (nom, catégorie, description,
// type), duplication, suppression et création d'un site à partir du modèle.

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Copy, Eye, Loader2, PenLine, Trash2 } from "lucide-react";
import { BTN_GHOST, BTN_PRIMARY, FIELD, FIELD_ERROR, LABEL } from "@/components/dashboard/ui";
import { TemplatePreview } from "@/components/templates/TemplatePreview";
import { deleteMyTemplate, duplicateMyTemplate, updateMyTemplate, type MyTemplateResult } from "./actions";

type Row = {
  id: string;
  name: string;
  category: string;
  description: string;
  siteType: "LANDING" | "STORE";
  createdAt: string;
  cover: { image: string | null; color: string | null; title: string };
  granted: boolean;
};

const DATE = new Intl.DateTimeFormat("fr-FR", { dateStyle: "long", timeZone: "Africa/Algiers" });

export function MyTemplates({ templates }: { templates: Row[] }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState("");
  const [editing, setEditing] = useState<string | null>(null);

  const run = (action: () => Promise<MyTemplateResult>, done?: () => void) => {
    setError("");
    startTransition(async () => {
      const result = await action().catch((): MyTemplateResult => ({ ok: false, error: "Le serveur ne répond pas. Réessayez." }));
      if (!result.ok) setError(result.error);
      else {
        done?.();
        router.refresh();
      }
    });
  };

  return (
    <div className="flex flex-col gap-4">
      {error && (
        <p role="alert" className={FIELD_ERROR}>
          {error}
        </p>
      )}
      <ul className="m-0 grid list-none grid-cols-1 gap-4 p-0">
        {templates.map((t) => (
          <li key={t.id} className="flex flex-col gap-4 rounded-card border border-line bg-surface p-4 sm:flex-row">
            <span className="relative block aspect-[4/3] w-full shrink-0 overflow-hidden rounded-control bg-page sm:w-48">
              <TemplatePreview preview={null} cover={t.cover} />
            </span>
            {editing === t.id ? (
              <EditForm row={t} pending={pending} onCancel={() => setEditing(null)} onSave={(meta) => run(() => updateMyTemplate(t.id, meta), () => setEditing(null))} />
            ) : (
              <div className="flex min-w-0 flex-1 flex-col gap-1">
                <span className="text-[11px] font-bold tracking-wide text-brand-ink uppercase">
                  {t.category} · {t.siteType === "STORE" ? "Boutique" : "Landing page"}
                </span>
                <span className="text-[15px] font-bold text-ink">{t.name}</span>
                {t.description && <span className="text-[13px] text-body">{t.description}</span>}
                <span className="text-[12px] text-faint">
                  Créé le {DATE.format(new Date(t.createdAt))} · IA :{" "}
                  <Link href="/parametres/donnees-ia" className="font-semibold text-brand-ink hover:underline">
                    {t.granted ? "autorisé" : "non autorisé"}
                  </Link>
                </span>
                <div className="mt-auto flex flex-wrap gap-2 pt-3">
                  <Link href={`/modeles/perso-${t.id}`} className={BTN_GHOST}>
                    <Eye size={15} aria-hidden />
                    Aperçu
                  </Link>
                  <Link href={`/sites/new?modele=perso:${t.id}`} className={BTN_PRIMARY}>
                    Créer un site
                  </Link>
                  <button type="button" className={BTN_GHOST} disabled={pending} onClick={() => setEditing(t.id)}>
                    <PenLine size={15} aria-hidden />
                    Modifier
                  </button>
                  <button type="button" className={BTN_GHOST} disabled={pending} onClick={() => run(() => duplicateMyTemplate(t.id))}>
                    <Copy size={15} aria-hidden />
                    Dupliquer
                  </button>
                  <button
                    type="button"
                    className={`${BTN_GHOST} text-red-700`}
                    disabled={pending}
                    onClick={() => {
                      if (window.confirm(`Supprimer le modèle « ${t.name} » ? Les sites déjà créés avec lui ne changent pas.`)) run(() => deleteMyTemplate(t.id));
                    }}
                  >
                    <Trash2 size={15} aria-hidden />
                    Supprimer
                  </button>
                </div>
              </div>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

function EditForm({
  row,
  pending,
  onSave,
  onCancel,
}: {
  row: Row;
  pending: boolean;
  onSave: (meta: { name: string; category: string; description: string; siteType: "LANDING" | "STORE" }) => void;
  onCancel: () => void;
}) {
  const [name, setName] = useState(row.name);
  const [category, setCategory] = useState(row.category);
  const [description, setDescription] = useState(row.description);
  const [siteType, setSiteType] = useState(row.siteType);
  const id = `modele-${row.id}`;
  return (
    <form
      className="flex flex-1 flex-col gap-3"
      onSubmit={(event) => {
        event.preventDefault();
        onSave({ name, category, description, siteType });
      }}
    >
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div>
          <label htmlFor={`${id}-name`} className={LABEL}>
            Nom
          </label>
          <input id={`${id}-name`} value={name} maxLength={60} onChange={(e) => setName(e.target.value)} className={FIELD} />
        </div>
        <div>
          <label htmlFor={`${id}-category`} className={LABEL}>
            Catégorie
          </label>
          <input id={`${id}-category`} value={category} maxLength={40} onChange={(e) => setCategory(e.target.value)} className={FIELD} />
        </div>
      </div>
      <div>
        <label htmlFor={`${id}-description`} className={LABEL}>
          Description
        </label>
        <textarea id={`${id}-description`} value={description} maxLength={300} rows={2} onChange={(e) => setDescription(e.target.value)} className={FIELD} />
      </div>
      <fieldset className="m-0 flex gap-4 border-0 p-0 text-[14px] text-ink">
        <legend className={LABEL}>Type</legend>
        {(["LANDING", "STORE"] as const).map((value) => (
          <label key={value} className="flex items-center gap-2">
            <input type="radio" name={`${id}-type`} checked={siteType === value} onChange={() => setSiteType(value)} className="accent-brand" />
            {value === "LANDING" ? "Landing page" : "Boutique"}
          </label>
        ))}
      </fieldset>
      <div className="flex gap-2">
        <button type="submit" className={BTN_PRIMARY} disabled={pending}>
          {pending && <Loader2 size={15} className="animate-spin" aria-hidden />}
          Enregistrer
        </button>
        <button type="button" className={BTN_GHOST} onClick={onCancel} disabled={pending}>
          Annuler
        </button>
      </div>
    </form>
  );
}
