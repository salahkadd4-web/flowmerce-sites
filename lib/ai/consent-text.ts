// lib/ai/consent-text.ts — texte du consentement IA, par modèle personnel.
//
// Toute modification du texte change sa version : un consentement donné sur une
// ancienne version reste tracé avec elle (TemplateConsent.textVersion).

export const CONSENT_TEXT_VERSION = "2026-11-28";

/** Finalité autorisée, enregistrée avec chaque consentement. */
export const CONSENT_PURPOSE = "ai-site-generation-dataset";

/** La case, mot pour mot (décochée par défaut). */
export const CONSENT_TEXT =
  "J'accepte que cette template soit utilisée par Flowmerce pour constituer un dataset destiné à améliorer et entraîner ses futurs modèles d'intelligence artificielle de génération de Landing Pages et de boutiques e-commerce.";

/** Ce que le vendeur doit savoir avant de cocher, affiché sous la case. */
export const CONSENT_DETAILS = [
  "Facultatif : refuser ne change rien à ce que vous pouvez faire sur Flowmerce.",
  "Sont utilisés : la structure, le design et les textes de ce modèle (sections, mise en page, couleurs, polices, réglages, textes commerciaux). Avant tout usage, sont retirés automatiquement : vos photos, le nom de votre boutique, vos coordonnées (téléphone, email, liens, réseaux), vos produits et les avis de vos clients. Ce retrait automatique ne peut pas tout reconnaître : n'écrivez pas d'autres données personnelles dans les textes d'un modèle que vous autorisez.",
  "Vous pouvez retirer votre accord à tout moment. Le modèle est alors exclu des prochaines collectes et des prochaines versions du dataset. Un modèle d'IA déjà entraîné ne peut pas « oublier » un exemple : il ne sera plus utilisé pour les entraînements suivants.",
  "N'autorisez que des modèles dont vous avez les droits sur les textes et le design.",
];
