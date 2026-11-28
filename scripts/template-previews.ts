/* eslint-disable no-console -- commande en ligne : sa progression est écrite sur la sortie standard. */
// scripts/template-previews.ts — captures d'écran des modèles de la bibliothèque, pour
// leurs cartes (galerie, assistant, éditeur) : public/templates/apercus/<id>.webp,
// 640 × 800 (page d'accueil de la démonstration vue à 1280 × 1600).
//
// À relancer après un changement des modèles, serveur de dev démarré (npm run dev) :
//   npm run templates:previews                     (les 100 modèles)
//   npm run templates:previews -- lp-mode-homme-1  (seulement ceux-là)
//
// Réglages (facultatifs) : PREVIEW_BASE (défaut http://localhost:3100), CHROME_PATH,
// PREVIEW_EMAIL et PREVIEW_PASSWORD (défaut : le vendeur de démonstration du seed).

import "./load-env";
import { mkdirSync } from "node:fs";
import path from "node:path";
import { chromium } from "playwright-core";
import sharp from "sharp";
import { LIBRARY } from "../templates/library";

const BASE = process.env.PREVIEW_BASE ?? "http://localhost:3100";
const CHROME = process.env.CHROME_PATH ?? "C:/Program Files/Google/Chrome/Application/chrome.exe";
const EMAIL = process.env.PREVIEW_EMAIL ?? "vendeur@test.local";
const PASSWORD = process.env.PREVIEW_PASSWORD ?? "motdepasse-test";
const OUT = path.join(process.cwd(), "public", "templates", "apercus");

async function main() {
  const asked = process.argv.slice(2);
  const known = new Set(LIBRARY.map((t) => t.id));
  const unknown = asked.filter((id) => !known.has(id));
  if (unknown.length) throw new Error(`Modèle inconnu : ${unknown.join(", ")}`);
  const ids = asked.length ? asked : LIBRARY.map((t) => t.id);
  mkdirSync(OUT, { recursive: true });

  const browser = await chromium.launch({ executablePath: CHROME, headless: true });
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 1600 }, locale: "fr-FR" });
    // La démonstration est réservée aux vendeurs connectés.
    await page.goto(`${BASE}/login`);
    await page.fill("#email", EMAIL);
    await page.fill("#password", PASSWORD);
    await Promise.all([page.waitForURL(`${BASE}/`, { timeout: 30_000 }), page.click('button[type="submit"]')]);

    for (const [index, id] of ids.entries()) {
      await page.goto(`${BASE}/apercu-modele/${id}`, { waitUntil: "networkidle", timeout: 90_000 });
      // Polices et images du haut de page chargées (sans attendre indéfiniment une image).
      await page.evaluate(async () => {
        await document.fonts.ready;
        document.querySelector("nextjs-portal")?.remove();
        const pending = [...document.images].filter((img) => !img.complete);
        for (const img of pending) img.loading = "eager";
        await Promise.race([
          Promise.all(pending.map((img) => new Promise((done) => { img.onload = img.onerror = done; }))),
          new Promise((done) => setTimeout(done, 8000)),
        ]);
      });
      await page.waitForTimeout(400);
      const png = await page.screenshot({ type: "png" });
      await sharp(png).resize(640, 800).webp({ quality: 72 }).toFile(path.join(OUT, `${id}.webp`));
      if ((index + 1) % 10 === 0 || index + 1 === ids.length) console.log(`${index + 1} / ${ids.length}`);
    }
  } finally {
    await browser.close();
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
