import { renderToStaticMarkup } from "react-dom/server";
import { Palette } from "lucide-react";
import { ColorSwatches } from "./ColorSwatches";
import { closingDocuments, placePopover, Popover } from "./Popover";
import { SegmentedChoice } from "./SegmentedChoice";
import { ToolbarButton } from "./ToolbarButton";

describe("ToolbarButton", () => {
  it("porte son nom en clair (lecteur d'écran et infobulle)", () => {
    const html = renderToStaticMarkup(<ToolbarButton label="Dupliquer la section" icon={Palette} onClick={() => {}} />);
    expect(html).toContain('aria-label="Dupliquer la section"');
    expect(html).toContain('title="Dupliquer la section"');
    expect(html).not.toContain("aria-pressed");
  });

  it("dit s'il est enfoncé quand c'est un interrupteur", () => {
    const html = renderToStaticMarkup(<ToolbarButton label="Gras" icon={Palette} active onClick={() => {}} />);
    expect(html).toContain('aria-pressed="true"');
  });
});

describe("Popover", () => {
  it("fermée : un bouton qui annonce sa fenêtre, sans la fenêtre", () => {
    const html = renderToStaticMarkup(
      <Popover label="Fond de la section" icon={Palette} text="Fond">
        <p>contenu</p>
      </Popover>,
    );
    expect(html).toContain('aria-haspopup="dialog"');
    expect(html).toContain('aria-expanded="false"');
    expect(html).toContain("Fond");
    expect(html).not.toContain('role="dialog"');
    expect(html).not.toContain("contenu");
  });
});

describe("ColorSwatches", () => {
  it("Automatique, les 8 couleurs du thème et une couleur personnalisée", () => {
    const html = renderToStaticMarkup(<ColorSwatches label="Couleur du titre" value="#16265c" onChange={() => {}} allowAuto />);
    expect(html.match(/<button/g)).toHaveLength(9);
    expect(html.match(/type="color"/g)).toHaveLength(1);
    expect(html).toContain('aria-label="Nuit" aria-pressed="true"');
    expect(html).toContain('aria-pressed="false"');
  });

  it("sans Automatique quand la couleur doit être fixée", () => {
    const html = renderToStaticMarkup(<ColorSwatches label="Fond" value="#ffffff" onChange={() => {}} />);
    expect(html.match(/<button/g)).toHaveLength(8);
  });
});

describe("SegmentedChoice", () => {
  it("un groupe de choix exclusifs, le choix courant coché", () => {
    const html = renderToStaticMarkup(
      <SegmentedChoice
        label="Espacement"
        value="normal"
        onChange={() => {}}
        options={[
          { value: "compact", label: "Compact" },
          { value: "normal", label: "Normal" },
        ]}
      />,
    );
    expect(html).toContain('role="radiogroup"');
    expect(html).toContain('aria-label="Espacement"');
    expect(html).toMatch(/aria-checked="true"[^>]*>Normal</);
    expect(html).toMatch(/aria-checked="false"[^>]*>Compact</);
  });
});

describe("placePopover", () => {
  const anchor = { left: 100, right: 160, top: 500, bottom: 530 };
  const view = { width: 400, height: 800 };

  it("s'ouvre sous le bouton quand la place suffit", () => {
    expect(placePopover({ anchor, panelHeight: 200, view, width: 264, toEnd: false })).toEqual({ top: 538, left: 100, width: 264 });
  });

  it("se replace au-dessus quand elle grandit et dépasse le bas", () => {
    expect(placePopover({ anchor, panelHeight: 400, view, width: 264, toEnd: false }).top).toBe(500 - 8 - 400);
  });

  it("reste dans la largeur de la page", () => {
    expect(placePopover({ anchor, panelHeight: 100, view: { width: 300, height: 800 }, width: 400, toEnd: false })).toMatchObject({ left: 8, width: 284 });
  });
});

describe("closingDocuments", () => {
  it("écoute aussi la page de l'éditeur quand la fenêtre est dans l'aperçu", () => {
    const parent = { id: "parent" } as unknown as Document;
    const inner = { defaultView: { parent: { document: parent } } } as unknown as Document;
    expect(closingDocuments(inner)).toEqual([inner, parent]);
  });

  it("une seule fois quand la fenêtre est déjà dans la page", () => {
    const self = {} as { defaultView?: unknown };
    self.defaultView = { parent: { document: self } };
    expect(closingDocuments(self as unknown as Document)).toEqual([self]);
  });
});
