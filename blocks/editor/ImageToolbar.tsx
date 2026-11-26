"use client";

// Barre d'une image dans l'éditeur, en bas de l'image quand sa section est
// choisie : remplacer l'image, sa description (lecteurs d'écran), et pour le bloc
// Image ses coins. La largeur se règle à la poignée (ResizableImageBox).

import { createUsePuck, registerOverlayPortal } from "@puckeditor/core";
import { ImageUp, MoveHorizontal, Proportions, SquareRoundCorner, Text } from "lucide-react";
import { useEffect, useRef } from "react";
import type { MediaValue } from "@/blocks/shared";
import { ImageUploader } from "@/components/media/ImageUploader";
import { Popover } from "./Popover";
import { SegmentedChoice } from "./SegmentedChoice";
import { TextInput } from "./TextInput";
import { ToolbarButton } from "./ToolbarButton";
import { useBlockSetter, type BlockProps } from "./use-block";

const usePuck = createUsePuck();

/** Sans imageProp (photo de la fiche produit, gérée dans Produits) : ni Remplacer ni Description. */
export type ImageToolbarProps = { blockId: string; imageProp?: string; altProp?: string; roundedProp?: string; widthProp?: string };

export function ImageToolbar({ blockId, imageProp, altProp, roundedProp, widthProp }: ImageToolbarProps) {
  const props = usePuck((s) => ((s.selectedItem?.props as BlockProps | undefined)?.id === blockId ? (s.selectedItem!.props as BlockProps) : null));
  const set = useBlockSetter(blockId);
  const bar = useRef<HTMLDivElement>(null);
  // Rien à proposer : pas de barre vide (photo produit dans ses proportions naturelles).
  const shown = props !== null && Boolean(imageProp || roundedProp || widthProp || props.imageHeight != null);

  useEffect(() => {
    if (!shown) return;
    return registerOverlayPortal(bar.current, { disableDrag: true });
  }, [shown]);

  if (!props || !shown) return null;
  const image = imageProp ? (props[imageProp] as MediaValue | null | undefined) : null;
  return (
    <div
      ref={bar}
      role="toolbar"
      aria-label="Image"
      onClick={(e) => e.stopPropagation()}
      className="absolute start-2 bottom-2 z-30 flex items-center gap-0.5 rounded-control border border-line bg-white p-1 text-ink shadow-lg"
    >
      {imageProp && (
        <Popover label="Remplacer l'image" icon={ImageUp} text="Remplacer" width={300}>
          <ImageUploader id={`remplacer-${blockId}`} value={image ? [image] : []} onChange={(images) => set(imageProp, images[0] ?? null)} max={1} />
        </Popover>
      )}
      {altProp && (
        <Popover label="Description de l'image" icon={Text} text="Description" width={300}>
          <TextInput
            label="Ce que montre l'image"
            hint="Lue par les lecteurs d'écran, et affichée si l'image ne se charge pas."
            value={String(props[altProp] ?? "")}
            onCommit={(value) => set(altProp, value)}
          />
        </Popover>
      )}
      {widthProp && (
        <Popover label="Largeur de l'image" icon={MoveHorizontal} text="Largeur">
          <SegmentedChoice
            label="Largeur"
            value={(props[widthProp] as "contained" | "full" | undefined) ?? "contained"}
            onChange={(value) => set(widthProp, value)}
            options={[
              { value: "contained", label: "Dans la page" },
              { value: "full", label: "Bord à bord" },
            ]}
          />
        </Popover>
      )}
      {props.imageHeight != null && (
        <ToolbarButton label="Retour aux proportions de la photo" icon={Proportions} onClick={() => set("imageHeight", null)}>
          <span className="max-sm:hidden">Proportions</span>
        </ToolbarButton>
      )}
      {roundedProp && (
        <Popover label="Coins de l'image" icon={SquareRoundCorner} text="Coins">
          <SegmentedChoice
            label="Coins"
            value={(props[roundedProp] as "none" | "soft" | "strong" | undefined) ?? "soft"}
            onChange={(value) => set(roundedProp, value)}
            options={[
              { value: "none", label: "Droits" },
              { value: "soft", label: "Doux" },
              { value: "strong", label: "Arrondis" },
            ]}
          />
        </Popover>
      )}
    </div>
  );
}
