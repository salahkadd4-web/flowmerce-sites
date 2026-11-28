"use client";

// Dans la démonstration, les liens du site (« /catalogue », « /produit/demo-1 ») restent
// dans la démonstration : ils sont préfixés par son adresse, y compris ceux ajoutés
// après coup (MutationObserver). Les images et fichiers internes ne changent pas.

import { useEffect } from "react";

const KEEP = /^\/(apercu-modele|media|templates|_next|api)(\/|$)/;

export function demoHref(href: string, base: string): string {
  if (!href.startsWith("/") || href.startsWith("//") || KEEP.test(href)) return href;
  return href === "/" ? base : `${base}${href}`;
}

export function DemoLinks({ base }: { base: string }) {
  useEffect(() => {
    const rewrite = () => {
      for (const link of document.querySelectorAll<HTMLAnchorElement>("a[href^='/']")) {
        const href = link.getAttribute("href") ?? "";
        const next = demoHref(href, base);
        if (next !== href) link.setAttribute("href", next);
      }
      for (const form of document.querySelectorAll<HTMLFormElement>("form[action^='/']")) {
        const action = form.getAttribute("action") ?? "";
        const next = demoHref(action, base);
        if (next !== action) form.setAttribute("action", next);
      }
    };
    rewrite();
    const observer = new MutationObserver(rewrite);
    observer.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["href", "action"] });
    return () => observer.disconnect();
  }, [base]);
  return null;
}
