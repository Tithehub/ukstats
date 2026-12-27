/** The three ready-made widgets on /embed. Each shows a register figure exactly as published; the ids are register metric ids. */
export const EXAMPLE_WIDGETS = [
  { id: "uk-cpi", name: "Inflation", blurb: "The ONS consumer prices index, annual rate." },
  { id: "uk-unemployment", name: "Unemployment", blurb: "The ONS unemployment rate." },
  {
    id: "uk-house-prices",
    name: "Average house price",
    blurb: "The UK House Price Index average price.",
  },
] as const;

export const WIDGET_SITE = "https://ukstats.co.uk";

/** Code a site owner pastes in: the live widget, then a plain link back to UKStats. */
export function embedCode(id: string, name: string): string {
  return `<iframe src="${WIDGET_SITE}/embed/${id}" width="360" height="270" style="border:0;max-width:100%" title="UK ${name.toLowerCase()} — live figure from UKStats" loading="lazy"></iframe>\n<p style="font-size:12px;margin:4px 0 0">Live UK ${name.toLowerCase()} figure from <a href="${WIDGET_SITE}/explained/${id}">UKStats</a></p>`;
}
