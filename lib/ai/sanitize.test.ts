import { classifyTemplate } from "./classify";
import { CONSENT_PURPOSE, CONSENT_TEXT, CONSENT_TEXT_VERSION } from "./consent-text";
import { contentHash, sanitizeTemplate } from "./sanitize";

const PAGE = {
  root: { props: { title: "", lang: "fr", headingFont: "playfair", bodyFont: "montserrat", brandColor: "#111111", corners: "square", stickyOrder: true, productId: "cmx-produit" } },
  content: [
    {
      type: "Hero",
      props: {
        id: "hero-1",
        title: "<p>Appelez le 0555 12 34 56 ou écrivez à amina@boutique.dz</p>",
        subtitle: "<p>Suivez-nous sur https://instagram.com/maboutique</p>",
        image: { url: "/media/" + "a".repeat(32) + ".webp", width: 1600, height: 900 },
        imageAlt: "Photo de Amina",
        buttonLabel: "Commander",
        buttonHref: "https://wa.me/213555123456",
        align: "center",
        style: { background: "image", backgroundColor: "#ffffff", backgroundImage: { url: "/media/" + "b".repeat(32) + ".webp", width: 1920, height: 1080 }, overlay: 40, spacing: "airy", width: "normal", minHeight: 0 },
      },
    },
    { type: "Reviews", props: { id: "avis", title: "Avis", showAverage: true, items: [{ name: "Karim Benali", city: "Oran", rating: 5, text: "Très bien, merci Karim" }] } },
    { type: "Footer", props: { id: "pied", shopName: "Maison Lina", phone: "0555 12 34 56", email: "lina@test.dz", facebook: "https://facebook.com/lina", instagram: "", tiktok: "", returnPolicy: "<p>Retour 7 jours</p>" } },
  ],
};

describe("nettoyage avant le dataset", () => {
  const { snapshot, removed } = sanitizeTemplate(PAGE);
  const text = JSON.stringify(snapshot);

  it("aucune coordonnée : téléphone, email, lien externe, réseau social", () => {
    expect(text).not.toMatch(/0555|amina@|lina@|instagram\.com|facebook\.com|wa\.me/);
    expect(text).toContain("[téléphone]");
    expect(text).toContain("[email]");
  });

  it("aucun nom de personne ni de boutique, aucune photo du vendeur", () => {
    expect(text).not.toMatch(/Karim|Benali|Maison Lina|Amina/);
    expect(text).not.toContain("/media/");
    expect(snapshot.content[0].props.image).toEqual({ placeholder: "image", width: 1600, height: 900 });
  });

  it("aucun identifiant de produit ni de section", () => {
    expect(text).not.toContain("cmx-produit");
    expect(snapshot.content.map((block) => block.props.id)).toEqual(["s1", "s2", "s3"]);
  });

  it("garde la structure et le design : sections, ordre, couleurs, polices, réglages", () => {
    expect(snapshot.content.map((block) => block.type)).toEqual(["Hero", "Reviews", "Footer"]);
    expect(snapshot.root.props).toMatchObject({ headingFont: "playfair", brandColor: "#111111", corners: "square", lang: "fr" });
    expect(snapshot.content[0].props).toMatchObject({ align: "center", style: { background: "image", overlay: 40, spacing: "airy" } });
    expect(snapshot.content[1].props).toMatchObject({ showAverage: true, items: [{ rating: 5 }] });
  });

  it("dit ce qui a été retiré", () => {
    expect(removed).toEqual(expect.arrayContaining(["root.productId", "Footer.phone", "Footer.email", "Footer.facebook", "Footer.shopName"]));
  });

  it("même contenu, même empreinte ; contenu changé, autre empreinte", () => {
    expect(contentHash(snapshot)).toBe(contentHash(sanitizeTemplate(structuredClone(PAGE)).snapshot));
    expect(contentHash(snapshot)).not.toBe(contentHash(sanitizeTemplate({ ...PAGE, content: PAGE.content.slice(1) }).snapshot));
  });
});

describe("classification", () => {
  it("type, secteur, structure, composants, style et complexité", () => {
    const meta = classifyTemplate(sanitizeTemplate(PAGE).snapshot, { siteType: "LANDING", sector: "Mode femme" });
    expect(meta).toMatchObject({
      schemaVersion: 1,
      siteType: "LANDING",
      sector: "Mode femme",
      lang: "fr",
      structure: ["Hero", "Reviews", "Footer"],
      components: ["Footer", "Hero", "Reviews"],
      style: { headingFont: "playfair", brandColor: "#111111", corners: "square", tone: "dark" },
    });
    expect(meta.complexity).toBe("simple");
    expect(meta.goal).toBe("conversion");
  });
});

describe("texte du consentement", () => {
  it("versionné, avec sa finalité, et honnête sur le retrait", () => {
    expect(CONSENT_TEXT_VERSION).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(CONSENT_PURPOSE).toBe("ai-site-generation-dataset");
    expect(CONSENT_TEXT).toContain("J'accepte que cette template soit utilisée par Flowmerce");
  });
});

describe("nettoyage : identité répétée ailleurs dans la page", () => {
  const page = {
    root: { props: {} },
    content: [
      { type: "Header", props: { id: "h", shopName: "Maison Lina", links: [] } },
      { type: "Hero", props: { id: "b", title: "<p>Bienvenue chez MAISON LINA</p>", subtitle: "<p>Karim de Oran adore ; appelez le (0555) 12-34-56</p>" } },
      { type: "Reviews", props: { id: "r", title: "Avis", items: [{ name: "Karim", city: "Oran", rating: 4, text: "x" }] } },
    ],
  };
  const text = JSON.stringify(sanitizeTemplate(page).snapshot);

  it("le nom de la boutique, un prénom ou une ville d'avis ne reste dans aucun texte", () => {
    expect(text).not.toMatch(/lina|karim|oran/i);
    expect(text).toContain("[boutique]");
  });

  it("téléphone avec parenthèses et tirets retiré", () => {
    expect(text).not.toMatch(/0555|12-34-56/);
  });
});
