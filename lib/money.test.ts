import { formatDA } from "./money";

it("en français : « 2 500 DA », espaces insécables", () => {
  expect(formatDA(2500)).toBe("2\u00a0500\u00a0DA");
});

it("en arabe : « 2 500 د.ج », le montant avant la devise", () => {
  expect(formatDA(2500, "ar")).toBe("2\u00a0500\u00a0د.ج");
});
