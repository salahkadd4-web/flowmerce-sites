"use client";

// Fenêtre « Versions » de l'éditeur : les publications de la page, la plus récente
// en premier. Restaurer remet une version dans le brouillon (après confirmation ;
// Ctrl+Z revient en arrière) : rien n'est publié tant que le vendeur ne clique pas
// sur « Publier ».

import { useGetPuck, type Data } from "@puckeditor/core";
import { History, Loader2, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { BTN_GHOST, BTN_PRIMARY, FIELD_ERROR, FOCUS, HINT } from "@/components/dashboard/ui";
import { listVersions, loadVersion, type VersionCardData } from "../actions";
import { restoreVersion } from "./restore-version";

type Props = { open: boolean; pageId: string; onClose: () => void };

const DATE = new Intl.DateTimeFormat("fr-FR", { dateStyle: "full", timeStyle: "short", timeZone: "Africa/Algiers" });
const SERVER_DOWN = "Le serveur ne répond pas. Réessayez.";

export function VersionsDialog({ open, pageId, onClose }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const getPuck = useGetPuck();
  const [versions, setVersions] = useState<VersionCardData[] | null>(null);
  const [error, setError] = useState("");
  const [confirming, setConfirming] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    if (open && !element.open) {
      element.showModal();
      void listVersions(pageId)
        .catch(() => ({ ok: false as const, error: SERVER_DOWN }))
        .then((result) => {
          if (result.ok) {
            setError("");
            setVersions(result.versions);
          } else setError(result.error);
        });
    }
    if (!open && element.open) element.close();
  }, [open, pageId]);

  const close = () => {
    setConfirming(null);
    onClose();
  };

  const restore = async (versionId: string) => {
    setBusy(true);
    setError("");
    const result = await loadVersion(pageId, versionId).catch(() => ({ ok: false as const, error: SERVER_DOWN }));
    setBusy(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    const { appState, dispatch } = getPuck();
    // recordHistory : sans lui, Puck ne garde pas setData dans l'historique, et Ctrl+Z
    // ne rendrait pas le brouillon d'avant.
    dispatch({ type: "setData", data: restoreVersion(appState.data, result.data) as Data, recordHistory: true });
    dispatch({ type: "setUi", ui: { itemSelector: null } });
    close();
  };

  return (
    <dialog
      ref={dialog}
      aria-labelledby="versions-title"
      onClose={close}
      onClick={(event) => {
        if (event.target === event.currentTarget) close();
      }}
      className="m-auto max-h-[90vh] w-[min(560px,calc(100vw-32px))] overflow-hidden rounded-card border border-line bg-surface p-0 shadow-2xl backdrop:bg-ink/40"
    >
      <div className="flex max-h-[90vh] flex-col">
        <div className="flex items-center justify-between border-b border-line px-5 py-4">
          <h2 id="versions-title" className="flex items-center gap-2 text-[16px] font-bold text-ink">
            <History size={17} aria-hidden />
            Versions publiées
          </h2>
          <button type="button" aria-label="Fermer" title="Fermer" onClick={close} className={`rounded-control p-1.5 text-body hover:text-ink ${FOCUS}`}>
            <X size={18} aria-hidden />
          </button>
        </div>

        <div className="flex flex-col gap-4 overflow-y-auto p-5">
          {error && (
            <p role="alert" className={FIELD_ERROR}>
              {error}
            </p>
          )}
          {versions === null && !error && (
            <p className={`${HINT} flex items-center gap-2`}>
              <Loader2 size={15} className="animate-spin" aria-hidden />
              Chargement des versions
            </p>
          )}
          {versions?.length === 0 && <p className={HINT}>Aucune version publiée pour l&apos;instant. Chaque publication apparaîtra ici.</p>}
          {versions && versions.length > 0 && (
            <ol className="m-0 flex list-none flex-col divide-y divide-line rounded-control border border-line p-0">
              {versions.map((version) => (
                <li key={version.id} className="flex flex-col gap-2 px-4 py-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[14px] font-semibold text-ink first-letter:uppercase">{DATE.format(new Date(version.publishedAt))}</span>
                    {version.live ? (
                      <span className="rounded-full bg-brand-soft px-2.5 py-0.5 text-[12px] font-semibold text-brand-ink">En ligne</span>
                    ) : !version.restorable ? (
                      <span className={HINT}>Version trop ancienne pour être restaurée</span>
                    ) : confirming !== version.id ? (
                      <button type="button" className={BTN_GHOST} disabled={busy} onClick={() => setConfirming(version.id)}>
                        Restaurer
                      </button>
                    ) : null}
                  </div>
                  {confirming === version.id && (
                    <div className="flex flex-wrap items-center gap-2 rounded-control bg-page p-3">
                      <p className="m-0 flex-1 text-[14px] text-ink">Remplacer votre brouillon par cette version ?</p>
                      <button type="button" className={BTN_PRIMARY} disabled={busy} onClick={() => void restore(version.id)}>
                        {busy && <Loader2 size={15} className="animate-spin" aria-hidden />}
                        Restaurer
                      </button>
                      <button type="button" className={BTN_GHOST} disabled={busy} onClick={() => setConfirming(null)}>
                        Annuler
                      </button>
                    </div>
                  )}
                </li>
              ))}
            </ol>
          )}
        </div>

        <p className={`${HINT} border-t border-line px-5 py-3`}>
          La restauration remplace votre brouillon. Rien n&apos;est publié tant que vous ne cliquez pas sur « Publier ».
        </p>
      </div>
    </dialog>
  );
}
