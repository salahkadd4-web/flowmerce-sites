// Options d'un produit telles que le vendeur les modifie : chaque option et chaque
// valeur garde une identité stable (key) et son libellé d'origine (from). Retaper
// « Rouge » en « Bordeaux » est donc un renommage, et non une suppression suivie
// d'un ajout : la variante garde son stock et ses commandes (lib/products.ts).
//
// Les stocks saisis sont rangés par identité (option et valeur), jamais par libellé :
// une valeur retapée qui passe un instant par le texte d'une autre (« Rouge foncé »
// effacé jusqu'à « Rouge ») ne prend pas son stock. Les libellés ne servent qu'à
// l'envoi.

import { variantKey, type OptionRename } from "@/lib/product-input";

export type EditableValue = { key: string; from: string | null; text: string };
export type EditableAxis = { key: string; from: string | null; name: string; values: EditableValue[] };

const newKey = () => crypto.randomUUID();

export function axesFromInitial(axes: { name: string; values: string[] }[]): EditableAxis[] {
  return axes.map((axis) => ({
    key: newKey(),
    from: axis.name,
    name: axis.name,
    values: axis.values.map((value) => ({ key: newKey(), from: value, text: value })),
  }));
}

/** Valeurs retenues d'une option : sans vide ni doublon, dans l'ordre saisi. */
function keptValues(axis: EditableAxis): EditableValue[] {
  const seen = new Set<string>();
  return axis.values.filter((value) => {
    const text = value.text.trim();
    if (!text || seen.has(text)) return false;
    seen.add(text);
    return true;
  });
}

/** Options retenues : nommées et avec au moins une valeur. */
const keptAxes = (axes: EditableAxis[]) => axes.filter((axis) => axis.name.trim() && keptValues(axis).length > 0);

/** Textes présents deux fois dans une même option : l'enregistrement est refusé. */
export function duplicateValues(axes: EditableAxis[]): string[] {
  const duplicates = new Set<string>();
  for (const axis of axes) {
    const seen = new Set<string>();
    for (const value of axis.values) {
      const text = value.text.trim();
      if (!text) continue;
      if (seen.has(text)) duplicates.add(text);
      seen.add(text);
    }
  }
  return [...duplicates];
}

export function toSubmit(axes: EditableAxis[]): { optionAxes: { name: string; values: string[] }[]; renames: OptionRename[] } {
  const optionAxes: { name: string; values: string[] }[] = [];
  const renames: OptionRename[] = [];
  for (const axis of keptAxes(axes)) {
    const name = axis.name.trim();
    const values = keptValues(axis);
    optionAxes.push({ name, values: values.map((v) => v.text.trim()) });
    if (axis.from === null) continue;

    const renamedValues: Record<string, string> = {};
    for (const value of values) {
      const text = value.text.trim();
      if (value.from !== null && value.from !== text) renamedValues[value.from] = text;
    }
    if (name !== axis.from || Object.keys(renamedValues).length > 0) renames.push({ from: axis.from, to: name, values: renamedValues });
  }
  return { optionAxes, renames };
}

export type StockRow = { id: string; label: string; key: string; loadedKey: string | null };

/**
 * Une ligne de stock par combinaison des valeurs retenues : identité stable (id),
 * libellé affiché, clé envoyée (key) et clé chargée (loadedKey, null si nouvelle).
 */
export function stockRows(axes: EditableAxis[]): StockRow[] {
  type Combo = { ids: string[]; options: Record<string, string>; loaded: Record<string, string> | null };
  let combos: Combo[] = [{ ids: [], options: {}, loaded: {} }];
  // Toutes les valeurs saisies, doublons compris : chaque case garde sa ligne pendant
  // la frappe (l'enregistrement est refusé tant qu'un doublon reste).
  for (const axis of keptAxes(axes)) {
    combos = combos.flatMap((combo) =>
      axis.values.filter((value) => value.text.trim()).map((value) => ({
        ids: [...combo.ids, `${axis.key}:${value.key}`],
        options: { ...combo.options, [axis.name.trim()]: value.text.trim() },
        loaded: combo.loaded && axis.from !== null && value.from !== null ? { ...combo.loaded, [axis.from]: value.from } : null,
      })),
    );
  }
  return combos.map((combo) => ({
    id: [...combo.ids].sort().join("|"),
    label: Object.values(combo.options).join(" / ") || "Stock du produit",
    key: variantKey(combo.options),
    loadedKey: combo.loaded ? variantKey(combo.loaded) : null,
  }));
}

/** Stocks chargés (par libellé), rangés par identité pour le formulaire. */
export function stocksFromInitial(stocks: Record<string, number>, axes: EditableAxis[]): Record<string, string> {
  const byIdentity: Record<string, string> = {};
  for (const row of stockRows(axes)) {
    if (row.loadedKey !== null && stocks[row.loadedKey] !== undefined) byIdentity[row.id] = String(stocks[row.loadedKey]);
  }
  return byIdentity;
}

/** Stocks à envoyer, par libellé d'après la modification ; 0 pour une case vide. */
export function stocksForSubmit(stocks: Record<string, string>, axes: EditableAxis[]): Record<string, number> {
  return Object.fromEntries(
    stockRows(axes).map((row) => {
      const text = (stocks[row.id] ?? "").trim();
      return [row.key, text === "" ? 0 : Number(text)];
    }),
  );
}
