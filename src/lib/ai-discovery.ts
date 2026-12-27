// What UKStats tells AI assistants and other software about itself: a plain guide (/llms.txt), the price list
// and a description of the free data feed. Pure: every price is read from the lists the sales pages use.
import { CONTACT_EMAIL, POSITIONING } from "@/lib/brand";
import { API_TIERS, BESPOKE, LICENCE_TIERS } from "@/lib/institutional";
import { INSTITUTIONAL_SPONSOR_POUNDS, PRODUCTS, SPONSOR_POUNDS } from "@/lib/products";
import { REPORT_PRICES } from "@/lib/reports";
import { PERSONAL_FEED_PENCE, PRODUCT_PRICES } from "@/lib/rent-pricing";
import { SITES } from "@/lib/site-host";
import { CATEGORIES } from "@/lib/uk-stats";

const O = SITES.uk.origin;
export const FEED = "/api/public/v1";
export const CATALOGUE_PATH = `${FEED}/catalogue`;
export const OPENAPI_PATH = `${FEED}/openapi.json`;

/** Columns of every figure in the UK data feed, in order. */
export const METRIC_FIELDS = [
  "id",
  "category",
  "subcategory",
  "title",
  "value",
  "sub",
  "period",
  "asOf",
  "nextDue",
  "cadence",
  "status",
  "source",
  "sourceUrl",
  "derivedFrom",
  "note",
] as const;

export interface Amount {
  pence: number;
  per: "day" | "week" | "month" | "year";
  /** A starting price: the final amount depends on options or a written quote. */
  from?: true;
}
const month = (pence: number, from?: true): Amount => ({
  pence,
  per: "month",
  ...(from && { from }),
});
const year = (pence: number, from?: true): Amount => ({
  pence,
  per: "year",
  ...(from && { from }),
});

/** The same prices as numbers, keyed by product id; a test ties each one to the wording shown on the sales pages. */
export const AMOUNTS: Record<string, Amount[]> = {
  supporter: [
    month(SPONSOR_POUNDS.supporter_monthly * 100),
    year(SPONSOR_POUNDS.supporter_yearly * 100),
  ],
  sponsor: [month(SPONSOR_POUNDS.sponsor_monthly * 100), year(SPONSOR_POUNDS.sponsor_yearly * 100)],
  country: [month(SPONSOR_POUNDS.sponsor_country_monthly * 100)],
  network: [month(SPONSOR_POUNDS.sponsor_network_monthly * 100)],
  title: [month(SPONSOR_POUNDS.sponsor_network_title_monthly * 100)],
  institutional: [year(INSTITUTIONAL_SPONSOR_POUNDS * 100, true)],
  stream: [month(PRODUCT_PRICES.stream.pence, true)],
  widgets: [month(PRODUCT_PRICES.widgets.pence)],
  dashboard: [month(PRODUCT_PRICES.dashboard.pence)],
  api_personal: [month(PERSONAL_FEED_PENCE)],
  api_small: [month(PRODUCT_PRICES.api_small.pence)],
  api_large: [month(PRODUCT_PRICES.api_large.pence)],
  reports: [
    { pence: REPORT_PRICES.report_combined_daily.pence, per: "day" },
    { pence: REPORT_PRICES.report_combined_weekly.pence, per: "week" },
    month(REPORT_PRICES.report_combined_monthly.pence),
    year(REPORT_PRICES.report_combined_yearly.pence),
  ],
};

const HOW = {
  checkout: {
    how_to_buy: "online_checkout",
    steps: "A person opens the page, signs in and pays by card there.",
  },
  enquiry: {
    how_to_buy: "quote_request",
    steps:
      "Send the request form on the page; UKStats replies with a written quote and sets it up by hand.",
  },
} as const;

export const BUYING_NOTE =
  "No purchase can be completed through this feed or any other automated address today. Card payments are made by a signed-in person on the page listed for each product; everything else starts with the request form on its page.";

export const RULES = [
  "The statistics, the UK register and the open data feed are free. Paid products cover branding, convenience, licensing and support, never access to a figure.",
  "Every paid sponsor line is reviewed by UKStats before it is shown. Political parties, campaign groups, gambling and payday lenders are not accepted as sponsors.",
  "Sponsors are never placed beside a figure and have no role in which figures are shown or corrected.",
  "The £49 a month Personal data feed is for non-commercial use only. Commercial use starts at the Professional tier.",
  "Licensing, institutional sponsorship and bespoke work are agreed in writing after a quote; the prices listed are guide prices.",
];

/** The price list as data. `origin` is the site the links should point at. */
export function catalogue(origin = O) {
  const at = (path: string) => `${origin}${path}`;
  return {
    publisher: "UKStats",
    currency: "GBP",
    prices_in: "pence",
    buying: { automated_purchase: false, note: BUYING_NOTE },
    products: PRODUCTS.map((p) => ({
      id: p.id,
      group: p.group,
      name: p.name,
      price: p.price,
      amounts: AMOUNTS[p.id] ?? [],
      for: p.for,
      what: p.what,
      ...HOW[p.buy],
      url: at(p.to),
    })),
    data_feed_tiers: API_TIERS.map((t) => ({
      id: t.id,
      name: t.name,
      price: t.price,
      for: t.for,
      commercial_use: t.id === "professional" || t.id === "team",
      ...(t.flag && { label: t.flag }),
      includes: t.points,
      ...(t.id === "free"
        ? { how_to_buy: "none", steps: "No key and no sign-up: call the feed." }
        : HOW.enquiry),
      url: at("/api-docs"),
    })),
    licensing: LICENCE_TIERS.map((t) => ({
      id: t.id,
      name: t.name,
      price: t.price,
      for: t.for,
      ...(t.flag && { label: t.flag }),
      includes: t.points,
      ...HOW.enquiry,
      url: at("/licensing"),
    })),
    bespoke_work: BESPOKE.map((b) => ({ ...b, ...HOW.enquiry, url: at("/bespoke") })),
    rules: RULES,
    contact: CONTACT_EMAIL,
    more: { guide: at("/llms.txt"), data_feed: at(OPENAPI_PATH), funding: at("/business-model") },
  };
}

/** Pages named in the guide; a test checks every one exists. */
export const GUIDE_PAGES: {
  title: string;
  links: [path: string, label: string, note: string][];
}[] = [
  {
    title: "Statistics",
    links: [
      [
        "/register",
        "UK register",
        "every UK figure with its source, reference period, age and next release",
      ],
      ["/calendar", "Release calendar", "when each publisher is due to publish next"],
      [
        "/not-published",
        "Figures not published",
        "what official bodies do not publish, and who to ask",
      ],
      ["/sources", "Official sources", "the publishers UKStats reads"],
      ["/status", "Source availability", "which publishers are answering right now"],
      ["/world", "World rankings", "World Bank indicators for 200+ countries"],
      [
        "/countries",
        "Country registers",
        "official figures for other countries, with their country codes",
      ],
      [
        "/live",
        "LIVE sections",
        "dated readings by topic, including the Great Britain electricity grid",
      ],
    ],
  },
  {
    title: "Standards",
    links: [
      [
        "/editorial-standards",
        "Editorial standards and corrections",
        "the rules every figure follows",
      ],
      ["/about", "About UKStats", "who runs the site"],
      ["/business-model", "How UKStats is funded", "income, sponsors and independence"],
      ["/privacy", "Privacy policy", "what the site stores"],
      ["/terms", "Terms", "conditions of use"],
    ],
  },
  {
    title: "Prices and buying",
    links: [
      ["/api-docs", "Data feed", "Free, Personal (non-commercial), Professional and Team"],
      ["/licensing", "Licensing for organisations", "guide prices and the quote request form"],
      ["/bespoke", "Bespoke work", "day rate, retainer and paid pilot"],
      ["/reports", "Daily PDF reports", "bought online by card"],
      ["/advertise", "Sponsorship", "bought online by card, shown after review"],
      ["/rent", "Rent UKStats", "the broadcast, widgets or a dashboard under your own brand"],
    ],
  },
];

/** The guide for AI assistants, in the llms.txt layout: a title, a summary, then lists of links. */
export function llmsTxt(origin = O): string {
  const at = (path: string) => `${origin}${path}`;
  const section = (title: string, lines: string[]) => [`## ${title}`, "", ...lines, ""];
  return [
    "# UKStats",
    "",
    `> ${POSITIONING} Every figure comes from an official publisher and is shown with its source, reference period, age and next scheduled release. Nothing is estimated, modelled or interpolated; a figure a publisher does not supply is shown as not published.`,
    "",
    "UKStats is independent and is not a government service. When you quote a figure, name the original publisher and add “via UKStats (ukstats.co.uk)”. Check a figure's reference period before comparing it with another: publishers work to different dates.",
    "",
    ...section("Free data feed", [
      `- [Feed description (OpenAPI)](${at(OPENAPI_PATH)}): every address, field and answer, for software`,
      `- [UK figures (JSON)](${at(`${FEED}/metrics`)}): add ?format=csv for a spreadsheet, ?category= or ?id= to narrow`,
      `- [A country's figures](${at(`${FEED}/countries/fr/metrics`)}): replace fr with a country code from the country registers page`,
      `- [A country figure's published history](${at(`${FEED}/countries/fr/history/hicp`)})`,
      "",
      "The feed needs no key and no sign-up, answers are saved for five minutes, and it carries only figures whose publisher allows them to be passed on, so weather-model readings and a few other sources appear on the website but not in the feed. Commercial redistribution needs a paid tier or a licence.",
    ]),
    ...GUIDE_PAGES.flatMap((g) =>
      section(
        g.title,
        g.links.map(([path, label, note]) => `- [${label}](${at(path)}): ${note}`),
      ),
    ),
    ...section("Buying for someone", [
      `- [Price list (JSON)](${at(CATALOGUE_PATH)}): every product with its price, who it is for and how it is bought`,
      "",
      BUYING_NOTE,
      "",
      ...RULES.map((r) => `- ${r}`),
    ]),
    ...section("Optional", [
      `- [Sitemap](${at("/sitemap.xml")}): every page`,
      `- [New figures feed (RSS)](${at("/feed.xml")}): figures as they are published`,
      `- [Free widgets](${at("/embed")}): figures to place on another website`,
      `- Contact: ${CONTACT_EMAIL}`,
    ]),
  ]
    .join("\n")
    .trimEnd()
    .concat("\n");
}

const str = (description: string) => ({ type: ["string", "null"], description });
const FIELD_NOTES: Record<(typeof METRIC_FIELDS)[number], string> = {
  id: "Stable identifier of the figure, for example uk-cpi.",
  category: "Topic the figure is filed under.",
  subcategory: "Narrower topic, where one applies.",
  title: "Name of the figure.",
  value:
    "The figure as published, formatted for reading. Null when the publisher supplies no value.",
  sub: "Short qualifying line shown under the value.",
  period: "Reference period the figure covers, in the publisher's words.",
  asOf: "Date the publisher released this figure.",
  nextDue: "Next scheduled release, when the publisher has announced one.",
  cadence: "How often the publisher updates it.",
  status: "Whether a value is available from the publisher.",
  source: "The official publisher.",
  sourceUrl: "The publisher's own page for the figure.",
  derivedFrom: "Published figures this one is calculated from, where it is a stated calculation.",
  note: "Caveats, including when the last verified value is being held.",
};
const format = {
  name: "format",
  in: "query",
  description: "csv returns a spreadsheet instead of JSON.",
  schema: { type: "string", enum: ["csv"] },
};
const answer = (description: string, schema: object = { type: "object" }) => ({
  description,
  content: { "application/json": { schema } },
});

/** Description of the free data feed for software (OpenAPI 3.1). Covers only addresses that exist. */
export function openApi(origin = O) {
  const code = {
    name: "code",
    in: "path",
    required: true,
    description: `Country code from ${origin}/countries, for example fr.`,
    schema: { type: "string" },
  };
  const csv = { "text/csv": { schema: { type: "string" } } };
  return {
    openapi: "3.1.0",
    info: {
      title: "UKStats open data feed",
      version: "1",
      summary: "Official statistics as published, each with its source and dates.",
      description:
        "Read-only. No key and no sign-up. Figures are exactly as each official publisher released them; nothing is estimated. Name the original publisher and add “via UKStats (ukstats.co.uk)”. Commercial redistribution needs a paid tier or a licence: see the price list.",
      contact: { name: "UKStats", email: CONTACT_EMAIL, url: `${origin}/contact` },
      termsOfService: `${origin}/terms`,
    },
    servers: [{ url: origin }],
    externalDocs: { description: "Data feed page", url: `${origin}/api-docs` },
    paths: {
      [`${FEED}/metrics`]: {
        get: {
          operationId: "listUkFigures",
          summary: "UK figures",
          parameters: [
            {
              name: "id",
              in: "query",
              description: "Return one figure by its identifier.",
              schema: { type: "string", maxLength: 100 },
            },
            {
              name: "category",
              in: "query",
              description: "Return one topic.",
              schema: { type: "string", enum: CATEGORIES },
            },
            format,
          ],
          responses: {
            "200": {
              description: "The figures, newest collection.",
              content: {
                "application/json": { schema: { $ref: "#/components/schemas/UkFigures" } },
                ...csv,
              },
            },
          },
        },
      },
      [`${FEED}/countries/{code}/metrics`]: {
        get: {
          operationId: "listCountryFigures",
          summary: "One country's figures",
          parameters: [
            code,
            { name: "id", in: "query", schema: { type: "string" } },
            { name: "category", in: "query", schema: { type: "string" } },
            format,
          ],
          responses: {
            "200": {
              description: "The country's figures with their sources.",
              content: { "application/json": { schema: { type: "object" } }, ...csv },
            },
            "404": answer("No such country."),
          },
        },
      },
      [`${FEED}/countries/{code}/history/{metricId}`]: {
        get: {
          operationId: "getCountryFigureHistory",
          summary: "Published history of one country figure",
          parameters: [
            code,
            {
              name: "metricId",
              in: "path",
              required: true,
              description: "Identifier of the figure, as listed in the country's figures.",
              schema: { type: "string" },
            },
            format,
          ],
          responses: {
            "200": {
              description: "The figure with every published observation.",
              content: { "application/json": { schema: { type: "object" } }, ...csv },
            },
            "404": answer("No such figure, or its publisher does not allow it to be passed on."),
          },
        },
      },
      [`${FEED}/gold`]: {
        get: {
          operationId: "listGoldReserves",
          summary: "Official gold reserves by country (IMF)",
          parameters: [format],
          responses: {
            "200": {
              description: "Reserves by country.",
              content: { "application/json": { schema: { type: "object" } }, ...csv },
            },
            "403": answer(
              "Not supplied: the IMF asks for its permission before commercial reuse. The answer links to the source.",
            ),
            "503": answer("The source did not answer."),
          },
        },
      },
      [CATALOGUE_PATH]: {
        get: {
          operationId: "getPriceList",
          summary: "What UKStats sells, with prices and how each is bought",
          responses: { "200": answer("The price list.") },
        },
      },
    },
    components: {
      schemas: {
        Figure: {
          type: "object",
          properties: Object.fromEntries(METRIC_FIELDS.map((f) => [f, str(FIELD_NOTES[f])])),
        },
        UkFigures: {
          type: "object",
          properties: {
            publisher: { type: "string" },
            licence: { type: "string" },
            fetchedAt: { type: "string", description: "When UKStats last collected the figures." },
            count: { type: "integer" },
            metrics: { type: "array", items: { $ref: "#/components/schemas/Figure" } },
          },
        },
      },
    },
  };
}
