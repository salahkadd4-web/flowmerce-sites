// lib/unknown-hosts.ts — hôtes sans site publié, retenus en mémoire bornée.
//
// Sans plafond, chaque nom inventé (robots, fautes de frappe) laissait une entrée
// dans le cache de données de Next (`unstable_cache` garde aussi les `null`). Ici :
// au plus `max` hôtes, oubliés après `ttlMs` ; le plus ancien part le premier.

export type UnknownHosts = {
  has(host: string): boolean;
  remember(host: string): void;
  forget(host: string): void;
  size(): number;
};

export function createUnknownHosts({ max, ttlMs, now = Date.now }: { max: number; ttlMs: number; now?: () => number }): UnknownHosts {
  // Ordre d'insertion de Map : la première clé est la plus ancienne.
  const expiries = new Map<string, number>();
  return {
    has(host) {
      const expiry = expiries.get(host);
      if (expiry === undefined) return false;
      if (expiry > now()) return true;
      expiries.delete(host);
      return false;
    },
    remember(host) {
      expiries.delete(host);
      expiries.set(host, now() + ttlMs);
      while (expiries.size > max) expiries.delete(expiries.keys().next().value as string);
    },
    forget(host) {
      expiries.delete(host);
    },
    size: () => expiries.size,
  };
}

/** Site de l'hôte, ou null ; un hôte inconnu ne touche plus la base pendant le délai. */
export async function lookupKnownHost<T>(host: string, memory: UnknownHosts, load: () => Promise<T | null>): Promise<T | null> {
  if (memory.has(host)) return null;
  const found = await load();
  if (found === null) memory.remember(host);
  return found;
}

/** Levée par la fonction mise en cache quand l'hôte n'a pas de site : `unstable_cache` ne garde pas une erreur. */
export class UnknownHost extends Error {
  constructor() {
    super("Hôte sans site publié");
  }
}
