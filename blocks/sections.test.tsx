import { renderToStaticMarkup } from "react-dom/server";
import { countdownConfig } from "@/blocks/countdown/config";
import { Countdown, remaining } from "@/blocks/countdown/Countdown";
import { algiersInputToIso, isoToAlgiersInput } from "@/blocks/countdown/schema";
import { faqConfig } from "@/blocks/faq/config";
import { Faq } from "@/blocks/faq/Faq";
import { featuresConfig } from "@/blocks/features/config";
import { Features } from "@/blocks/features/Features";
import { reviewsConfig } from "@/blocks/reviews/config";
import { averageRating, Reviews } from "@/blocks/reviews/Reviews";
import { sizeGuideConfig } from "@/blocks/size-guide/config";
import { SizeGuide, visibleColumns } from "@/blocks/size-guide/SizeGuide";
import { BLOCK_SCHEMAS, BLOCK_TYPES } from "@/blocks/schemas";

describe("les nouvelles sections", () => {
  it.each([
    ["Faq", faqConfig.defaultProps],
    ["Features", featuresConfig.defaultProps],
    ["Reviews", reviewsConfig.defaultProps],
    ["Countdown", countdownConfig.defaultProps],
    ["SizeGuide", sizeGuideConfig.defaultProps],
  ] as const)("%s : réglages par défaut valides et enregistrés", (type, defaults) => {
    expect(BLOCK_TYPES).toContain(type);
    const result = BLOCK_SCHEMAS[type].safeParse({ id: "x", ...defaults });
    expect(result.success ? "ok" : JSON.stringify(result.error.issues[0])).toBe("ok");
  });
});

describe("dans l'éditeur, le titre arrive en élément modifiable", () => {
  const editable = <span data-editable>Titre modifiable</span>;
  it.each([
    ["Faq", () => <Faq {...faqConfig.defaultProps!} title={editable} />],
    ["Features", () => <Features {...featuresConfig.defaultProps!} title={editable} />],
    ["Reviews", () => <Reviews {...reviewsConfig.defaultProps!} title={editable} />],
    ["Countdown", () => <Countdown {...countdownConfig.defaultProps!} title={editable} editing now={0} />],
    ["SizeGuide", () => <SizeGuide {...sizeGuideConfig.defaultProps!} title={editable} />],
  ] as const)("%s affiche ce titre", (_type, element) => {
    expect(renderToStaticMarkup(element())).toContain("Titre modifiable");
  });
});

describe("FAQ", () => {
  it("chaque question s'ouvre sans JavaScript, la réponse garde ses lignes", () => {
    const html = renderToStaticMarkup(
      <Faq {...faqConfig.defaultProps!} items={[{ question: "Délai ?", answer: "2 à 5 jours.\nPartout." }]} />,
    );
    expect(html).toContain("<details");
    expect(html).toContain("<summary");
    expect(html).toContain("Délai ?");
    expect(html.match(/<p[ >]/g)?.length).toBeGreaterThanOrEqual(2);
  });

  it("une question vide n'est pas affichée, une FAQ vide non plus", () => {
    expect(renderToStaticMarkup(<Faq {...faqConfig.defaultProps!} title="" items={[{ question: " ", answer: "x" }]} />)).toBe("");
  });

  it("refuse le HTML d'une réponse : il est affiché comme du texte", () => {
    const html = renderToStaticMarkup(<Faq {...faqConfig.defaultProps!} items={[{ question: "Q", answer: "<script>x</script>" }]} />);
    expect(html).not.toContain("<script>");
  });
});

describe("Avantages", () => {
  it("affiche l'icône choisie et ignore un élément sans titre ni texte", () => {
    const html = renderToStaticMarkup(
      <Features
        {...featuresConfig.defaultProps!}
        items={[
          { icon: "truck", title: "Livraison 58 wilayas", text: "" },
          { icon: "shield", title: "", text: "" },
        ]}
      />,
    );
    expect(html).toContain("Livraison 58 wilayas");
    expect(html.match(/<li/g)).toHaveLength(1);
    expect(html).toContain("<svg");
  });

  it("le schéma refuse une icône hors de la liste", () => {
    const bad = { id: "x", ...featuresConfig.defaultProps, items: [{ icon: "javascript", title: "a", text: "" }] };
    expect(BLOCK_SCHEMAS.Features.safeParse(bad).success).toBe(false);
  });
});

describe("Avis clients", () => {
  it("note moyenne arrondie au dixième, sur les avis affichés", () => {
    expect(averageRating([{ rating: 5 }, { rating: 4 }, { rating: 4 }])).toBe(4.3);
    expect(averageRating([])).toBeNull();
  });

  it("affiche prénom, wilaya, note lisible et moyenne", () => {
    const html = renderToStaticMarkup(
      <Reviews {...reviewsConfig.defaultProps!} items={[{ name: "Amina", city: "Oran", rating: 5, text: "Très belle qualité" }]} />,
    );
    expect(html).toContain("Amina");
    expect(html).toContain("Oran");
    expect(html).toContain("5 sur 5");
    expect(html).toContain("Très belle qualité");
  });

  it("en arabe, la note est écrite en arabe", () => {
    const html = renderToStaticMarkup(
      <Reviews {...reviewsConfig.defaultProps!} lang="ar" items={[{ name: "أمينة", city: "وهران", rating: 4, text: "ممتاز" }]} />,
    );
    expect(html).toContain("4 من 5");
  });

  it("dans l'éditeur seulement, un rappel : de vrais avis de clients", () => {
    const props = { ...reviewsConfig.defaultProps! };
    expect(renderToStaticMarkup(<Reviews {...props} editing />)).toContain("vrais avis");
    expect(renderToStaticMarkup(<Reviews {...props} />)).not.toContain("vrais avis");
  });

  it("le schéma refuse une note hors de 1 à 5", () => {
    const bad = { id: "x", ...reviewsConfig.defaultProps, items: [{ name: "a", city: "", rating: 6, text: "b" }] };
    expect(BLOCK_SCHEMAS.Reviews.safeParse(bad).success).toBe(false);
  });
});

describe("Offre limitée", () => {
  it("heure d'Algérie (UTC+1) ↔ date ISO", () => {
    expect(algiersInputToIso("2026-12-31T23:59")).toBe("2026-12-31T22:59:00.000Z");
    expect(isoToAlgiersInput("2026-12-31T22:59:00.000Z")).toBe("2026-12-31T23:59");
    expect(algiersInputToIso("pas une date")).toBe("");
  });

  it("temps restant en jours, heures, minutes, secondes", () => {
    const now = Date.parse("2026-12-01T00:00:00Z");
    expect(remaining("2026-12-02T01:02:03.000Z", now)).toEqual({ days: 1, hours: 1, minutes: 2, seconds: 3 });
    expect(remaining("2026-11-30T00:00:00.000Z", now)).toBeNull();
    expect(remaining("", now)).toBeNull();
  });

  it("affiche le titre et le compte à rebours avant la fin, rien après", () => {
    const now = Date.parse("2026-12-01T00:00:00Z");
    const future = { ...countdownConfig.defaultProps!, endsAt: "2026-12-03T00:00:00.000Z" };
    const html = renderToStaticMarkup(<Countdown {...future} now={now} />);
    expect(html).toContain(future.title);
    expect(html).toContain("timer");
    expect(renderToStaticMarkup(<Countdown {...future} endsAt="2026-11-01T00:00:00.000Z" now={now} />)).toBe("");
  });

  it("dans l'éditeur, une offre sans date reste visible pour qu'on la règle", () => {
    const html = renderToStaticMarkup(<Countdown {...countdownConfig.defaultProps!} endsAt="" editing now={0} />);
    expect(html).toContain("date de fin");
  });
});

describe("Guide des tailles", () => {
  const props = {
    ...sizeGuideConfig.defaultProps!,
    headers: { c1: "Taille", c2: "Poitrine", c3: "", c4: "", c5: "" },
    rows: [
      { c1: "S", c2: "84-88", c3: "", c4: "", c5: "" },
      { c1: "", c2: "", c3: "", c4: "", c5: "" },
    ],
  };

  it("n'affiche que les colonnes remplies", () => {
    expect(visibleColumns(props.headers, props.rows)).toEqual(["c1", "c2"]);
  });

  it("un tableau avec en-têtes de colonnes, sans ligne vide", () => {
    const html = renderToStaticMarkup(<SizeGuide {...props} />);
    expect(html).toContain("<table");
    expect(html).toContain('scope="col"');
    expect(html.match(/<tr/g)).toHaveLength(2);
  });
});
