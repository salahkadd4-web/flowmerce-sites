// lib/ai/consent-text.ts — texte du consentement IA : une case du formulaire de
// création d'un site (landing page ou boutique), décochée par défaut.
//
// Toute modification du texte change sa version : un consentement donné sur une
// ancienne version reste tracé avec elle (SiteConsent.textVersion).

export const CONSENT_TEXT_VERSION = "2026-11-28-site";

/** Finalité autorisée, enregistrée avec chaque consentement. */
export const CONSENT_PURPOSE = "ai-site-generation-dataset";

/** La case, mot pour mot. */
export const CONSENT_TEXT = "Utiliser ce modèle pour entraîner le modèle d'IA de Flowmerce";

/** Une ligne sous la case : ce qui est utilisé, ce qui ne l'est jamais, et le retrait. */
export const CONSENT_HINT =
  "Facultatif. Seuls la structure, le design et les textes de vos pages sont utilisés, sans vos photos, coordonnées, produits ni clients. Vous pouvez retirer cet accord à tout moment depuis « Mes sites ».";
