"use client";

// Bouton « Commander » collé en bas de l'écran du téléphone : mène au formulaire de
// commande (#commande). Il s'efface quand le formulaire est à l'écran, et n'apparaît
// pas si la page n'en a pas.

import { ShoppingBag } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { BUYER_TEXT, type PageLang } from "@/blocks/i18n";

type Props = { label: string; lang: PageLang };

export function StickyOrderButton({ label, lang }: Props) {
  const bar = useRef<HTMLDivElement>(null);
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    // Document de la page (l'aperçu de l'éditeur est dans un cadre) : ownerDocument.
    const doc = bar.current?.ownerDocument;
    const form = doc?.getElementById("commande");
    if (!form) {
      const timer = setTimeout(() => setHidden(true), 0);
      return () => clearTimeout(timer);
    }
    const view = doc?.defaultView ?? window;
    const observer = new view.IntersectionObserver(([entry]) => setHidden(entry.isIntersecting), { threshold: 0.15 });
    observer.observe(form);
    return () => observer.disconnect();
  }, []);

  const text = label.trim() || BUYER_TEXT[lang].orderNow;

  return (
    <div
      ref={bar}
      aria-hidden={hidden || undefined}
      className={`fixed inset-x-0 bottom-0 z-40 border-t border-black/10 bg-white/95 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-[0_-4px_16px_rgba(0,0,0,0.08)] backdrop-blur transition-transform duration-300 sm:hidden ${
        hidden ? "pointer-events-none translate-y-full" : ""
      }`}
    >
      <a
        href="#commande"
        tabIndex={hidden ? -1 : undefined}
        className="flex w-full items-center justify-center gap-2 rounded-control bg-brand px-6 py-3.5 text-base font-bold text-on-brand focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current"
      >
        <ShoppingBag size={18} aria-hidden />
        <span dir="auto">{text}</span>
      </a>
    </div>
  );
}
