// Montants en dinars : « 2 500 DA » (« 2 500 د.ج » sur une page en arabe), espaces
// insécables (le montant ne se coupe pas). Chiffres latins, les plus lus en Algérie.

const NBSP = " ";

export function formatDA(amount: number, lang: "fr" | "ar" = "fr"): string {
  const digits = Math.round(amount).toString().replace(/\B(?=(\d{3})+(?!\d))/g, NBSP);
  return `${digits}${NBSP}${lang === "ar" ? "د.ج" : "DA"}`;
}
