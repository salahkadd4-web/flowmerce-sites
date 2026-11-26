// Restaurer une publication dans le brouillon : la version reprend sections, textes,
// couleurs et réglages de la page ; le titre d'onglet et le produit de la page
// restent ceux d'aujourd'hui (ils appartiennent à la page, pas à son design).

type PageData = { root?: { props?: Record<string, unknown> }; content?: unknown[] };

const KEPT_ROOT_PROPS = ["title", "productId"] as const;

export function restoreVersion(current: unknown, version: unknown): unknown {
  const page = (current ?? {}) as PageData;
  const restored = structuredClone(version) as PageData;
  const currentRoot = page.root?.props ?? {};
  const rootProps: Record<string, unknown> = { ...(restored.root?.props ?? {}) };
  for (const key of KEPT_ROOT_PROPS) {
    if (currentRoot[key] !== undefined) rootProps[key] = currentRoot[key];
  }
  return { ...restored, root: { ...(restored.root ?? {}), props: rootProps } };
}
