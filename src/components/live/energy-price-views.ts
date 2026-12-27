export type PriceView =
  "household" | "business" | "compare" | "consumption" | "europe" | "calculator";
export const PRICE_VIEWS: readonly { id: PriceView; label: string }[] = [
  { id: "household", label: "Household" },
  { id: "business", label: "Business" },
  { id: "compare", label: "Compare" },
  { id: "consumption", label: "Consumption" },
  { id: "europe", label: "Europe" },
  { id: "calculator", label: "Cost calculator" },
];
