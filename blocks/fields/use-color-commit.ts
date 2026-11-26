"use client";

// Sélecteur de couleur natif : l'événement « input » arrive à chaque position du
// glissé, « change » une seule fois, au relâchement. React confond les deux dans
// onChange : ce crochet écoute « change » lui-même, pour n'enregistrer qu'une
// étape d'annulation par couleur choisie.

import { useEffect, useRef } from "react";

export function useColorCommit(onCommit: (value: string) => void) {
  const input = useRef<HTMLInputElement>(null);
  const latest = useRef(onCommit);

  useEffect(() => {
    latest.current = onCommit;
  });

  useEffect(() => {
    const element = input.current;
    if (!element) return;
    const commit = () => latest.current(element.value);
    element.addEventListener("change", commit);
    return () => element.removeEventListener("change", commit);
  }, []);

  return input;
}
