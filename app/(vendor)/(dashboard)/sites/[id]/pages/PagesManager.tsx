"use client";

// Liste des pages d'un site et création d'une page. Champs écrits comme ceux du
// formulaire « Créer un site » (libellé au-dessus, aide et erreur en dessous).

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Copy, FilePlus2, Home, Loader2, PenLine, Send, Trash2 } from "lucide-react";
import { BTN_GHOST, BTN_PRIMARY, FIELD, FIELD_ERROR, FOCUS, HINT, LABEL, Notice } from "@/components/dashboard/ui";
import { PAGE_KIND_LABELS, PAGE_KINDS, type PageKind } from "@/lib/page-kinds";
import { slugifySubdomain } from "@/lib/subdomain";
import { createPage, deletePage, publishDrafts, renamePage, syncChrome, type PageActionResult } from "./actions";

type PageRow = { id: string; title: string; slug: string; home: boolean; published: boolean; updatedAt: string };

type Props = { siteId: string; siteAddress: string; pages: PageRow[] };

const failure = (result: PageActionResult) => (result.ok ? null : result);

export function PagesManager({ siteId, siteAddress, pages }: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [notice, setNotice] = useState<{ ok: boolean; message: string } | null>(null);
  const [editing, setEditing] = useState<string | null>(null);

  const run = (action: () => Promise<PageActionResult>, success: (result: PageActionResult) => string | null) => {
    setNotice(null);
    startTransition(async () => {
      const result = await action().catch((): PageActionResult => ({ ok: false, error: "Le serveur ne répond pas. Réessayez." }));
      const message = success(result);
      if (!result.ok) setNotice({ ok: false, message: result.error });
      else if (message) setNotice({ ok: true, message });
      if (result.ok) router.refresh();
    });
  };

  return (
    <div className="flex flex-col">
      {notice && (
        <div className="border-b border-line p-4">
          <Notice tone={notice.ok ? "info" : "danger"} title={notice.message} />
        </div>
      )}
      {pages.some((page) => !page.published) && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-page p-5">
          <p className="text-[14px] text-body">
            {pages.filter((page) => !page.published).length} page(s) en brouillon : leurs liens du menu ne mènent nulle part tant qu&apos;elles ne sont pas publiées.
          </p>
          <button
            type="button"
            className={BTN_PRIMARY}
            disabled={pending}
            onClick={() => run(() => publishDrafts(siteId), (result) => (result.ok ? `${result.updated ?? 0} page(s) publiée(s).` : null))}
          >
            <Send size={15} aria-hidden />
            Publier les pages en brouillon
          </button>
        </div>
      )}
      <ul className="m-0 list-none divide-y divide-line p-0">
        {pages.map((page) => (
          <li key={page.id} className="flex flex-col gap-3 p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="flex items-center gap-2 text-[14px] font-bold text-ink">
                  {page.home && <Home size={14} aria-hidden className="text-brand" />}
                  {page.title}
                </p>
                <p className="mt-0.5 text-[12px] text-body" dir="ltr">
                  {siteAddress}/{page.slug}
                </p>
              </div>
              <span className={`rounded-full px-2.5 py-0.5 text-[12px] font-semibold ${page.published ? "bg-green-50 text-green-800" : "bg-page text-body"}`}>
                {page.published ? "En ligne" : "Brouillon"}
              </span>
            </div>
            {editing === page.id ? (
              <RenameForm
                page={page}
                pending={pending}
                onCancel={() => setEditing(null)}
                onSave={(title, slug, done) =>
                  run(
                    () => renamePage(page.id, { title, slug }),
                    (result) => {
                      done(failure(result));
                      if (result.ok) setEditing(null);
                      return result.ok ? "Page enregistrée." : null;
                    },
                  )
                }
              />
            ) : (
              <div className="flex flex-wrap gap-2">
                <Link href={`/edit/${page.id}`} className={BTN_GHOST}>
                  <PenLine size={15} aria-hidden />
                  Modifier la page
                </Link>
                <button type="button" className={BTN_GHOST} disabled={pending} onClick={() => setEditing(page.id)}>
                  {page.home ? "Renommer" : "Titre et adresse"}
                </button>
                {!page.home && (
                  <button
                    type="button"
                    className={`${BTN_GHOST} text-red-700`}
                    disabled={pending}
                    onClick={() => {
                      if (!window.confirm(`Supprimer la page « ${page.title} » ? Elle disparaîtra du site.`)) return;
                      run(() => deletePage(page.id), (result) => (result.ok ? "Page supprimée." : null));
                    }}
                  >
                    <Trash2 size={15} aria-hidden />
                    Supprimer
                  </button>
                )}
              </div>
            )}
          </li>
        ))}
      </ul>

      {pages.length > 1 && (
        <div className="flex flex-col gap-2 border-t border-line p-5">
          <p className="text-[14px] font-bold text-ink">En-tête et pied de page</p>
          <p className={`${HINT} mt-0`}>Modifiez-les sur l&apos;accueil, puis recopiez-les sur toutes les autres pages, en ligne comme en brouillon.</p>
          <div>
            <button
              type="button"
              className={BTN_GHOST}
              disabled={pending}
              onClick={() =>
                run(
                  () => syncChrome(siteId),
                  (result) => (result.ok ? `En-tête et pied de page recopiés sur ${result.updated ?? 0} page${(result.updated ?? 0) > 1 ? "s" : ""}.` : null),
                )
              }
            >
              <Copy size={15} aria-hidden />
              Reprendre ceux de l&apos;accueil
            </button>
          </div>
        </div>
      )}

      <NewPageForm
        pending={pending}
        siteAddress={siteAddress}
        onCreate={(input, done) =>
          run(
            () => createPage(siteId, input),
            (result) => {
              done(failure(result));
              if (result.ok && result.pageId) router.push(`/edit/${result.pageId}`);
              return null;
            },
          )
        }
      />
    </div>
  );
}

type Done = (error: { field?: "title" | "slug"; error: string } | null) => void;

function RenameForm({ page, pending, onSave, onCancel }: { page: PageRow; pending: boolean; onSave: (title: string, slug: string, done: Done) => void; onCancel: () => void }) {
  const [title, setTitle] = useState(page.title);
  const [slug, setSlug] = useState(page.slug);
  const [error, setError] = useState<{ field?: string; error: string } | null>(null);
  const id = `page-${page.id}`;
  return (
    <form
      className="flex flex-col gap-3 rounded-card border border-line bg-page p-4"
      onSubmit={(event) => {
        event.preventDefault();
        onSave(title, slug, setError);
      }}
    >
      <div>
        <label htmlFor={`${id}-title`} className={LABEL}>
          Titre de la page
        </label>
        <input id={`${id}-title`} value={title} maxLength={80} onChange={(e) => setTitle(e.target.value)} className={FIELD} disabled={pending} />
        {error?.field === "title" && <p className={FIELD_ERROR}>{error.error}</p>}
      </div>
      {!page.home && (
        <div>
          <label htmlFor={`${id}-slug`} className={LABEL}>
            Adresse
          </label>
          <input id={`${id}-slug`} value={slug} maxLength={60} dir="ltr" onChange={(e) => setSlug(e.target.value.toLowerCase())} className={FIELD} disabled={pending} />
          <p className={HINT}>Changer l&apos;adresse casse les liens déjà partagés vers cette page.</p>
          {error?.field === "slug" && <p className={FIELD_ERROR}>{error.error}</p>}
        </div>
      )}
      {error && !error.field && <p className={FIELD_ERROR}>{error.error}</p>}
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

function NewPageForm({
  pending,
  siteAddress,
  onCreate,
}: {
  pending: boolean;
  siteAddress: string;
  onCreate: (input: { title: string; slug: string; kind: PageKind }, done: Done) => void;
}) {
  const [kind, setKind] = useState<PageKind>("about");
  const [title, setTitle] = useState(PAGE_KIND_LABELS.about.title);
  const [slug, setSlug] = useState(slugifySubdomain(PAGE_KIND_LABELS.about.title));
  const [slugEdited, setSlugEdited] = useState(false);
  const [error, setError] = useState<{ field?: string; error: string } | null>(null);

  const chooseKind = (next: PageKind) => {
    setKind(next);
    const nextTitle = PAGE_KIND_LABELS[next].title;
    setTitle(nextTitle);
    if (!slugEdited) setSlug(slugifySubdomain(nextTitle));
  };

  return (
    <form
      className="flex flex-col gap-5 border-t border-line p-5"
      onSubmit={(event) => {
        event.preventDefault();
        onCreate({ title, slug, kind }, setError);
      }}
    >
      <p className="flex items-center gap-2 text-[16px] font-bold text-ink">
        <FilePlus2 size={17} aria-hidden className="text-brand" />
        Nouvelle page
      </p>
      <fieldset className="m-0 border-0 p-0">
        <legend className={LABEL}>Type de page</legend>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {PAGE_KINDS.map((value) => (
            <label
              key={value}
              className={`flex cursor-pointer flex-col gap-0.5 rounded-card border-2 p-3 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-brand ${
                kind === value ? "border-brand bg-brand-soft" : "border-line hover:border-brand/40"
              } ${FOCUS}`}
            >
              <input type="radio" name="kind" value={value} checked={kind === value} onChange={() => chooseKind(value)} className="sr-only" disabled={pending} />
              <span className="text-[14px] font-bold text-ink">{PAGE_KIND_LABELS[value].name}</span>
              <span className="text-[12px] text-body">{PAGE_KIND_LABELS[value].hint}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="new-page-title" className={LABEL}>
            Titre de la page
          </label>
          <input
            id="new-page-title"
            value={title}
            maxLength={80}
            disabled={pending}
            onChange={(e) => {
              setTitle(e.target.value);
              if (!slugEdited) setSlug(slugifySubdomain(e.target.value).slice(0, 60));
            }}
            className={FIELD}
          />
          {error?.field === "title" && <p className={FIELD_ERROR}>{error.error}</p>}
        </div>
        <div>
          <label htmlFor="new-page-slug" className={LABEL}>
            Adresse
          </label>
          <input
            id="new-page-slug"
            value={slug}
            maxLength={60}
            dir="ltr"
            disabled={pending}
            onChange={(e) => {
              setSlugEdited(true);
              setSlug(e.target.value.toLowerCase());
            }}
            className={FIELD}
            aria-describedby="new-page-slug-hint"
          />
          <p id="new-page-slug-hint" className={HINT} dir="ltr">
            {siteAddress}/{slug || "…"}
          </p>
          {error?.field === "slug" && <p className={FIELD_ERROR}>{error.error}</p>}
        </div>
      </div>
      {error && !error.field && <p className={FIELD_ERROR}>{error.error}</p>}
      <div>
        <button type="submit" className={BTN_PRIMARY} disabled={pending}>
          {pending && <Loader2 size={15} className="animate-spin" aria-hidden />}
          Créer la page
        </button>
      </div>
    </form>
  );
}
