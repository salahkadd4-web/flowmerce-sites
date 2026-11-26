import { axesFromInitial, duplicateValues, stockRows, stocksForSubmit, stocksFromInitial, toSubmit, type EditableAxis } from "./option-editor";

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

  it("ignore les valeurs vides", () => {
    const edited = edit(axesFromInitial([{ name: "Taille", values: ["39"] }]), (axes) => {
      axes[0].values.push({ key: "vide", from: null, text: "  " });
    });
    expect(toSubmit(edited).optionAxes).toEqual([{ name: "Taille", values: ["39"] }]);
  });
});

describe("duplicateValues", () => {
  it("signale deux valeurs au même texte dans une option", () => {
    const edited = edit(axesFromInitial([{ name: "Taille", values: ["39", "40"] }]), (axes) => {
      axes[0].values[1].text = " 39 ";
    });
    expect(duplicateValues(edited)).toEqual(["39"]);
    expect(duplicateValues(axesFromInitial([{ name: "Taille", values: ["39", "40"] }]))).toEqual([]);
  });
});

describe("stocks par identité", () => {
  it("le stock suit la valeur retapée, sans toucher celle dont le texte est traversé", () => {
    const loaded = axesFromInitial([{ name: "Couleur", values: ["Rouge", "Rouge foncé"] }]);
    const stocks = stocksFromInitial({ "Couleur=Rouge": 7, "Couleur=Rouge foncé": 3 }, loaded);
    // « Rouge foncé » effacé jusqu'à « Rouge », puis retapé « Rouge vif » : les stocks ne bougent pas.
    const passing = edit(loaded, (axes) => {
      axes[0].values[1].text = "Rouge";
    });
    expect(stockRows(passing).map((row) => stocks[row.id])).toEqual(["7", "3"]);
    const final = edit(loaded, (axes) => {
      axes[0].values[1].text = "Rouge vif";
    });
    expect(stocksForSubmit(stocks, final)).toEqual({ "Couleur=Rouge": 7, "Couleur=Rouge vif": 3 });
  });

  it("une valeur ajoutée part de zéro, le produit sans option garde son stock", () => {
    const loaded = axesFromInitial([]);
    expect(stocksForSubmit(stocksFromInitial({ "": 4 }, loaded), loaded)).toEqual({ "": 4 });
    const colors = axesFromInitial([{ name: "Couleur", values: ["Rouge"] }]);
    const added = edit(colors, (axes) => {
      axes[0].values.push({ key: "n", from: null, text: "Vert" });
    });
    expect(stocksForSubmit(stocksFromInitial({ "Couleur=Rouge": 2 }, colors), added)).toEqual({ "Couleur=Rouge": 2, "Couleur=Vert": 0 });
  });
});
