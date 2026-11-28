// Secteur généraliste : la répartition de la mission totalise 48 par type ; ces deux
// modèles complètent jusqu'à 50 sans changer les nombres demandés par catégorie.

import type { Sector } from "./types";

export const GENERALISTE_SECTOR: Sector = {
  id: "generaliste",
  label: "Généraliste (tous produits)",
  landingCount: 2,
  storeCount: 2,
  photos: null,
  fonts: [
    { heading: "montserrat", body: "montserrat" },
    { heading: "system", body: "system" },
  ],
  palettes: [
    { brand: "#4f46e5", dark: "#16265c", soft: "#f7f8fc" },
    { brand: "#0f766e", dark: "#0b2e2b", soft: "#eef8f6" },
  ],
  corners: ["rounded", "pill"],
  names: { landing: ["Vente Express", "Produit Star"], store: ["Bazar en Ligne", "Tout pour Vous"] },
  hero: { title: "Le produit que tout le monde veut", subtitle: "Commandez en une minute, payez à la livraison, partout en Algérie.", button: "Commander maintenant" },
  heroAlt: { title: "Tout ce qu'il vous faut", subtitle: "Des produits utiles au quotidien, à des prix justes." },
  features: [
    { icon: "truck", title: "Livraison 69 wilayas", text: "À domicile ou au bureau de livraison." },
    { icon: "banknote", title: "Paiement à la livraison", text: "Vous payez à la réception du colis." },
    { icon: "phone", title: "Confirmation par téléphone", text: "Nous vous appelons avant l'envoi." },
  ],
  faq: [
    { question: "Comment je passe commande ?", answer: "Remplissez le formulaire : nous vous appelons pour confirmer." },
    { question: "Puis-je annuler ma commande ?", answer: "Oui, avant l'envoi, lors de l'appel de confirmation." },
  ],
  reviews: [
    ["Amina", "Alger", "Commande simple et livraison rapide."],
    ["Karim", "Oran", "Produit conforme, je recommande."],
    ["Sara", "Constantine", "Très bon service client."],
  ],
  story: { title: "Acheter en toute confiance", body: "<p>Nous vous appelons avant chaque envoi, et vous ne payez qu'à la réception.</p>" },
  offer: "Offre du jour : livraison à moitié prix",
  products: [
    { name: "Produit vedette", price: 2900, compare: 3900, description: "Notre meilleure vente." },
    { name: "Produit pratique", price: 1900, compare: null, description: "Utile au quotidien." },
    { name: "Pack économique", price: 4900, compare: 5900, description: "Trois produits à prix réduit." },
    { name: "Nouveauté", price: 3500, compare: null, description: "Arrivée cette semaine." },
  ],
  categories: ["Meilleures ventes", "Nouveautés", "Promotions"],
  ar: {
    hero: { title: "المنتج الذي يريده الجميع", subtitle: "اطلب في دقيقة وادفع عند الاستلام في كل الجزائر." },
    heroAlt: { title: "كل ما تحتاجه", subtitle: "منتجات مفيدة يومياً بأسعار مناسبة." },
    story: { title: "تسوّق بكل ثقة", body: "<p>نتصل بك قبل كل إرسال، ولا تدفع إلا عند الاستلام.</p>" },
    products: ["المنتج المميّز", "منتج عملي", "حزمة اقتصادية", "جديد"],
    categories: ["الأكثر مبيعاً", "الجديد", "العروض"],
    offer: "عرض اليوم: التوصيل بنصف السعر",
  },
};
