import { renderToStaticMarkup } from "react-dom/server";
import { SidebarShell } from "./SidebarShell";

it("la zone qui défile contient ses éléments positionnés (textes pour lecteurs d'écran) : la page ne défile pas une seconde fois", () => {
  const html = renderToStaticMarkup(
    <SidebarShell sidebar={<nav />}>
      <span className="sr-only">(fait)</span>
    </SidebarShell>,
  );
  const main = html.match(/<main class="([^"]*)"/)?.[1] ?? "";
  // Sans ancêtre positionné, un élément « absolute » (sr-only) échappe au défilement
  // de <main> et allonge le document : seconde barre de défilement, zone blanche.
  expect(main.split(" ")).toEqual(expect.arrayContaining(["relative", "overflow-y-auto"]));
});
