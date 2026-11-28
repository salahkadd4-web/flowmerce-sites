"use client";

// Catégories et sous-catégories : ajouter, renommer, supprimer.

import { useState, useTransition } from "react";
import { FolderPlus, Loader2, PenLine, Trash2 } from "lucide-react";
import { BTN_GHOST, BTN_PRIMARY, FIELD, FIELD_ERROR, HINT, LABEL } from "@/components/dashboard/ui";
import type { CategoryNode } from "@/lib/categories";
import { createCategory, deleteCategory, renameCategory, type CategoryActionResult } from "./actions";

export function CategoriesManager({ categories }: { categories: CategoryNode[] }) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState("");
  const [name, setName] = useState("");
  const [parentId, setParentId] = useState("");
  const [editing, setEditing] = useState<{ id: string; name: string } | null>(null);

  const run = (action: () => Promise<CategoryActionResult>, onDone?: () => void) => {
    setError("");
    startTransition(async () => {
      const result = await action().catch((): CategoryActionResult => ({ ok: false, error: "Le serveur ne répond pas. Réessayez." }));
      if (!result.ok) setError(result.error);
      else onDone?.();
    });
  };

  const row = (category: { id: string; name: string; slug: string }, child: boolean) => (
    <li key={category.id} className={`flex flex-wrap items-center justify-between gap-3 py-3 ${child ? "ps-6" : ""}`}>
      {editing?.id === category.id ? (
        <form
          className="flex flex-1 flex-wrap items-center gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            run(() => renameCategory(category.id, editing.name), () => setEditing(null));
          }}
        >
          <label htmlFor={`cat-${category.id}`} className="sr-only">
            Nom de la catégorie
          </label>
          <input id={`cat-${category.id}`} value={editing.name} maxLength={60} onChange={(e) => setEditing({ id: category.id, name: e.target.value })} className={`${FIELD} max-w-64`} />
          <button type="submit" className={BTN_PRIMARY} disabled={pending}>
            Enregistrer
          </button>
          <button type="button" className={BTN_GHOST} onClick={() => setEditing(null)} disabled={pending}>
            Annuler
          </button>
        </form>
      ) : (
        <>
          <span className="min-w-0">
            <span className={`text-[14px] ${child ? "text-body" : "font-bold text-ink"}`}>{category.name}</span>
            <span className="ms-2 text-[12px] text-faint" dir="ltr">
              /categorie/{category.slug}
            </span>
          </span>
          <span className="flex gap-2">
            <button type="button" className={BTN_GHOST} disabled={pending} onClick={() => setEditing({ id: category.id, name: category.name })}>
              <PenLine size={14} aria-hidden />
              Renommer
            </button>
            <button
              type="button"
              className={`${BTN_GHOST} text-red-700`}
              disabled={pending}
              onClick={() => {
                if (!window.confirm(`Supprimer « ${category.name} » ? Les produits ne sont pas supprimés ; ses sous-catégories deviennent des catégories.`)) return;
                run(() => deleteCategory(category.id));
              }}
            >
              <Trash2 size={14} aria-hidden />
              Supprimer
            </button>
          </span>
        </>
      )}
    </li>
  );

  return (
    <div className="flex flex-col">
      {categories.length > 0 && (
        <ul className="m-0 list-none divide-y divide-line px-5 py-2">
          {categories.map((category) => (
            <li key={category.id} className="list-none">
              <ul className="m-0 list-none p-0">
                {row(category, false)}
                {category.children.map((child) => row(child, true))}
              </ul>
            </li>
          ))}
        </ul>
      )}
      <form
        className="flex flex-col gap-4 border-t border-line p-5"
        onSubmit={(event) => {
          event.preventDefault();
          run(() => createCategory(name, parentId), () => {
            setName("");
            setParentId("");
          });
        }}
      >
        <p className="flex items-center gap-2 text-[15px] font-bold text-ink">
          <FolderPlus size={16} aria-hidden className="text-brand" />
          Nouvelle catégorie
        </p>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="new-category" className={LABEL}>
              Nom
            </label>
            <input id="new-category" value={name} maxLength={60} onChange={(e) => setName(e.target.value)} className={FIELD} placeholder="Robes" disabled={pending} />
          </div>
          <div>
            <label htmlFor="new-category-parent" className={LABEL}>
              Dans la catégorie
            </label>
            <select id="new-category-parent" value={parentId} onChange={(e) => setParentId(e.target.value)} className={FIELD} disabled={pending}>
              <option value="">Aucune (catégorie principale)</option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
            <p className={HINT}>Une sous-catégorie, comme « Robes » dans « Femme ».</p>
          </div>
        </div>
        {error && (
          <p role="alert" className={FIELD_ERROR}>
            {error}
          </p>
        )}
        <div>
          <button type="submit" className={BTN_PRIMARY} disabled={pending}>
            {pending && <Loader2 size={15} className="animate-spin" aria-hidden />}
            Ajouter
          </button>
        </div>
      </form>
    </div>
  );
}
