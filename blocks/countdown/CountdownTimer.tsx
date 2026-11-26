"use client";

// Compte à rebours de l'offre limitée : se met à jour chaque seconde et, à la date
// de fin, masque sa section (la page en cache peut avoir été rendue avant la fin).

import { useEffect, useRef, useState } from "react";
import { remaining } from "./remaining";

type Labels = { days: string; hours: string; minutes: string; seconds: string };

type Props = {
  endsAt: string;
  /** Heure du rendu serveur : le premier rendu client est identique (hydratation). */
  initialNow: number;
  labels: Labels;
  /** Sur le site : masquer la section à la fin. Dans l'éditeur : la garder. */
  hideWhenDone: boolean;
  boxClassName: string;
  locale: string;
};

export function CountdownTimer({ endsAt, initialNow, labels, hideWhenDone, boxClassName, locale }: Props) {
  const [now, setNow] = useState(initialNow);
  const root = useRef<HTMLDivElement>(null);
  const left = remaining(endsAt, now);

  useEffect(() => {
    const tick = () => setNow(Date.now());
    // Premier relevé aussitôt monté : la page en cache a pu être rendue bien avant.
    const first = setTimeout(tick, 0);
    const timer = setInterval(tick, 1000);
    return () => {
      clearTimeout(first);
      clearInterval(timer);
    };
  }, []);

  useEffect(() => {
    if (left || !hideWhenDone) return;
    const section = root.current?.closest<HTMLElement>("[data-countdown]");
    if (section) section.hidden = true;
  }, [left, hideWhenDone]);

  const parts = [
    { value: left?.days ?? 0, label: labels.days },
    { value: left?.hours ?? 0, label: labels.hours },
    { value: left?.minutes ?? 0, label: labels.minutes },
    { value: left?.seconds ?? 0, label: labels.seconds },
  ];

  return (
    <div ref={root} role="timer" className="flex justify-center gap-2 sm:gap-3" dir="ltr">
      {parts.map((part) => (
        <span key={part.label} className={`flex min-w-16 flex-col items-center rounded-card px-3 py-2 ${boxClassName}`}>
          <span className="text-2xl font-extrabold tabular-nums sm:text-3xl">{part.value.toLocaleString(locale, { minimumIntegerDigits: 2 })}</span>
          <span className="text-[12px] font-semibold opacity-80">{part.label}</span>
        </span>
      ))}
    </div>
  );
}
