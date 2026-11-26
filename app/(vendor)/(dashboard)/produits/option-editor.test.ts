import { axesFromInitial, renameStockKeys, toSubmit, type EditableAxis } from "./option-editor";

function edit(axes: EditableAxis[], change: (axes: EditableAxis[]) => void): EditableAxis[] {
  const copy = structuredClone(axes);
  change(copy);
  return copy;
}

describe("toSubmit", () => {
  it("envoie les valeurs et le renommage d'une valeur retapée", () => {
    const loaded = axesFromInitial([{ name: "Couleur", values: ["Rouge", "Bleu"] }]);
    const edited = edit(loaded, (axes) => {
      axes[0].values[0].text = "Bordeaux";
      axes[0].values.push({ key: "nouvelle", from: null, text: "Vert" });
    });
    expect(toSubmit(edited)).toEqual({
      optionAxes: [{ name: "Couleur", values: ["Bordeaux", "Bleu", "Vert"] }],
      renames: [{ from: "Couleur", to: "Couleur", values: { Rouge: "Bordeaux" } }],
    });
  });

  it("renomme l'option elle-même", () => {
    const edited = edit(axesFromInitial([{ name: "Taille", values: ["39"] }]), (axes) => {
      axes[0].name = "Pointure";
    });
    expect(toSubmit(edited).renames).toEqual([{ from: "Taille", to: "Pointure", values: {} }]);
  });

  it("n'envoie pas de renommage pour une option ajoutée ou inchangée", () => {
    const loaded = axesFromInitial([{ name: "Taille", values: ["39"] }]);
    const edited = edit(loaded, (axes) => {
      axes.push({ key: "axe", from: null, name: "Couleur", values: [{ key: "v", from: null, text: "Noir" }] });
    });
    expect(toSubmit(edited).renames).toEqual([]);
  });

  it("ignore les valeurs vides et retire les doublons", () => {
    const edited = edit(axesFromInitial([{ name: "Taille", values: ["39", "40"] }]), (axes) => {
      axes[0].values[1].text = " 39 ";
      axes[0].values.push({ key: "vide", from: null, text: "  " });
    });
    expect(toSubmit(edited).optionAxes).toEqual([{ name: "Taille", values: ["39"] }]);
    // « 40 » retapé « 39 » rejoint une valeur existante : ce n'est pas un renommage.
    expect(toSubmit(edited).renames).toEqual([]);
  });
});

describe("renameStockKeys", () => {
  it("fait suivre le stock saisi au renommage", () => {
    const before = axesFromInitial([{ name: "Couleur", values: ["Rouge", "Bleu"] }]);
    const after = edit(before, (axes) => {
      axes[0].values[0].text = "Bordeaux";
    });
    expect(renameStockKeys({ "Couleur=Rouge": "7", "Couleur=Bleu": "2" }, before, after)).toEqual({
      "Couleur=Bordeaux": "7",
      "Couleur=Bleu": "2",
    });
  });

  it("garde le stock du produit sans option", () => {
    expect(renameStockKeys({ "": "4" }, [], [])).toEqual({ "": "4" });
  });
});
