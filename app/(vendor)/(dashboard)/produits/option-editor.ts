// Options d'un produit telles que le vendeur les modifie : chaque option et chaque
// valeur garde une identité stable (key) et son libellé d'origine (from). Retaper
// « Rouge » en « Bordeaux » est donc un renommage, et non une suppression suivie
// d'un ajout : la variante garde son stock et ses commandes (lib/products.ts).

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

export function toSubmit(axes: EditableAxis[]): { optionAxes: { name: string; values: string[] }[]; renames: OptionRename[] } {
  const optionAxes: { name: string; values: string[] }[] = [];
  const renames: OptionRename[] = [];
  for (const axis of axes) {
    const name = axis.name.trim();
    const values = keptValues(axis);
    if (!name || values.length === 0) continue;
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

/** Chaque combinaison de valeurs, par identité, avec sa clé de stock (libellés). */
function combinations(axes: EditableAxis[]): Map<string, string> {
  let combos: { ids: string[]; options: Record<string, string> }[] = [{ ids: [], options: {} }];
  for (const axis of axes) {
    combos = combos.flatMap((combo) =>
      axis.values.map((value) => ({
        ids: [...combo.ids, `${axis.key}:${value.key}`],
        options: { ...combo.options, [axis.name.trim()]: value.text.trim() },
      })),
    );
  }
  return new Map(combos.map((combo) => [[...combo.ids].sort().join("|"), variantKey(combo.options)]));
}

/** Stocks saisis, réindexés par les libellés d'après la modification. */
export function renameStockKeys(stocks: Record<string, string>, before: EditableAxis[], after: EditableAxis[]): Record<string, string> {
  const previous = combinations(before);
  const next: Record<string, string> = {};
  for (const [ids, key] of combinations(after)) {
    const old = previous.get(ids);
    if (old !== undefined && stocks[old] !== undefined) next[key] = stocks[old];
  }
  return next;
}
