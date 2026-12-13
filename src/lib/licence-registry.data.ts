// Central source and licensing registry. One record per outside provider, from the provider's own terms as read on CHECKED.
// verdict: "ok" = commercial use allowed on the stated conditions; "no" = not without permission or a paid licence;
// "unclear" = permission could not be established. paid: may the material appear in what UKStats sells
// (PDF reports, rented broadcasts, the data feed)? Anything not "ok" is held out of paid products.
// read: "read" = publisher's text read directly; "search" = publisher's text seen through search; "partial"/"none" = not established.
export const LICENCE_CHECKED = "2026-12-13";
export type Verdict = "ok" | "no" | "unclear";
export interface LicenceRecord {
  id: string; provider: string; usedFor: string; hosts: string[]; dataLicence: string; service: string;
  verdict: Verdict; paid: boolean; attribution: string; termsUrl: string; read: "read" | "search" | "partial" | "none";
}
const r = (id: string, provider: string, usedFor: string, hosts: string[], dataLicence: string, service: string, verdict: Verdict, attribution: string, termsUrl: string, read: LicenceRecord["read"]): LicenceRecord =>
  ({ id, provider, usedFor, hosts, dataLicence, service, verdict, paid: verdict === "ok", attribution, termsUrl, read });
const OGL = "Contains public sector information licensed under the Open Government Licence v3.0.";

export const LICENCE_REGISTRY: readonly LicenceRecord[] = [
  // Weather
  r("open-meteo", "Open-Meteo (free service)", "UK and country temperature cards, globe weather", ["open-meteo.com"], "CC BY 4.0", "Free service is for non-commercial use only; under 10,000 calls a day", "no", "Open-Meteo, CC BY 4.0", "https://open-meteo.com/en/terms", "read"),
  r("met-norway", "MET Norway Locationforecast (not in use — candidate)", "Possible replacement for today's temperature", ["api.met.no"], "NLOD 2.0 and CC BY 4.0", "Identify the site in each request, cache as instructed, under 20 requests a second", "ok", "Data from MET Norway", "https://api.met.no/doc/License", "read"),
  r("metoffice-warnings", "Met Office warnings", "UK weather warnings", ["metoffice.gov.uk"], "Open Government Licence where the Met Office says so; other products differ", "None established for the warnings feed", "unclear", OGL, "https://www.metoffice.gov.uk/policies/legal", "search"),
  // News
  r("bbc-rss", "BBC News headline feeds", "Globe news layer, broadcast ticker", ["feeds.bbci.co.uk", "bbc.co.uk"], "BBC copyright", "Permission needed before any business use of the feeds; a fee may apply", "no", "As the BBC's permission specifies", "https://www.bbc.co.uk/usingthebbc/terms/can-i-use-bbc-content-for-my-business/", "search"),
  r("sky-rss", "Sky News headline feed", "Globe news layer, broadcast ticker", ["feeds.skynews.com"], "Not established", "Terms page could not be read", "unclear", "Not established", "https://news.sky.com/info/rss", "none"),
  r("guardian-rss", "The Guardian headline feeds", "Globe news layer (feed currently refused)", ["theguardian.com"], "Guardian copyright", "Personal, non-commercial use only unless licensed", "no", "As a licence specifies", "https://www.theguardian.com/help/terms-of-service", "read"),
  r("google-news", "Google News search feed", "Globe news layer", ["news.google.com"], "Publishers' copyright", "No permission to republish established", "unclear", "Not established", "https://policies.google.com/terms", "partial"),
  // Aviation
  r("opensky", "OpenSky Network", "Flights (switched off 13 Dec 2026)", ["opensky-network.org"], "Bespoke agreement", "Any for-profit use needs a written licence", "no", "As a written licence specifies", "https://opensky-network.org/about/terms-of-use", "search"),
  r("adsb-lol", "adsb.lol", "Flights", ["api.adsb.lol", "adsb.lol"], "Open Database Licence 1.0", "500 requests a day per address without a key", "ok", "Aircraft positions from adsb.lol, Open Database Licence 1.0", "https://www.adsb.lol/docs/open-data/api", "read"),
  // Cameras
  r("tfl", "Transport for London", "Road cameras", ["api.tfl.gov.uk"], "TfL Transport Data Service terms", "Operative terms could not be read", "unclear", "Powered by TfL Open Data", "https://tfl.gov.uk/corporate/terms-and-conditions/transport-data-service", "partial"),
  r("caltrans", "Caltrans", "Road cameras (the only continuous feeds on the stream)", ["cwwp2.dot.ca.gov"], "Not established", "Use must not degrade the service; redistribution terms not established", "unclear", "Caltrans", "https://cwwp2.dot.ca.gov/closed-circuit-television-cameras.html", "partial"),
  r("drivebc", "DriveBC", "Road cameras", ["drivebc.ca"], "Open Government Licence – British Columbia", "None established", "ok", "Contains information licensed under the Open Government Licence – British Columbia.", "https://www2.gov.bc.ca/gov/content/data/policy-standards/data-policies/open-data/open-government-licence-bc", "search"),
  r("fintraffic", "Fintraffic Digitraffic", "Road cameras", ["digitraffic.fi"], "CC BY 4.0", "None established", "ok", "Source: Fintraffic / digitraffic.fi, license CC 4.0 BY", "https://www.digitraffic.fi/en/terms-of-service", "read"),
  r("nzta", "NZ Transport Agency", "Road cameras", ["trafficnz.info", "nzta.govt.nz"], "Not established", "Terms could not be read", "unclear", "Not established", "https://www.nzta.govt.nz/about-us/about-this-site/terms-of-use/", "partial"),
  r("vegagerdin", "Icelandic Road Administration", "Road cameras", ["vegagerdin.is"], "CC BY 4.0", "None established", "ok", "Icelandic Road and Coastal Administration (IRCA), CC BY 4.0", "https://www.vegagerdin.is/vegagerdin/gagnasafn/vefthjonustur/terms-and-conditions", "search"),
  r("data-gov-hk", "DATA.GOV.HK", "Road cameras", ["data.gov.hk"], "Portal terms: commercial and non-commercial use allowed", "None established", "ok", "Source and ownership named, with DATA.GOV.HK", "https://data.gov.hk/en/terms-and-conditions", "read"),
  r("tripcheck", "Oregon TripCheck", "Road cameras", ["tripcheck.com"], "Not established; some cameras belong to partner agencies", "Not established", "unclear", "Not established", "https://tripcheck.com/Pages/API", "search"),
  // Maps and imagery
  r("osm-tiles", "OpenStreetMap tile server", "Background of /maps", ["tile.openstreetmap.org"], "Map data ODbL; tile service has its own policy", "Ordinary display allowed with credit; access can be withdrawn; no bulk use", "ok", "© OpenStreetMap contributors", "https://operations.osmfoundation.org/policies/tiles/", "read"),
  r("natural-earth", "Natural Earth", "Globe borders and place names", ["naturalearthdata.com"], "Public domain", "None (self-hosted)", "ok", "None required", "https://www.naturalearthdata.com/about/terms-of-use/", "search"),
  r("globe-textures", "Globe surface pictures", "Globe", [], "Origin of the picture files not established", "—", "unclear", "Not established", "https://www.nasa.gov/nasa-brand-center/images-and-media/", "partial"),
  // UK official
  r("ons", "Office for National Statistics", "Most UK figures", ["ons.gov.uk", "nomisweb.co.uk"], "Open Government Licence v3", "None established", "ok", "Source: Office for National Statistics licensed under the Open Government Licence v.3.0", "https://www.ons.gov.uk/methodology/geography/licences", "read"),
  r("gov-uk", "GOV.UK (Home Office, MoD, DESNZ, Environment Agency, UKHSA, Defra)", "Immigration, defence, energy prices, alerts", ["gov.uk"], "Open Government Licence v3, with stated exceptions", "None established", "ok", OGL, "https://www.gov.uk/help/terms-conditions", "read"),
  r("land-registry", "HM Land Registry UK HPI", "House prices", ["landregistry.data.gov.uk"], "Open Government Licence v3", "None established", "ok", "Contains HM Land Registry data © Crown copyright and database right. This data is licensed under the Open Government Licence v3.0.", "https://www.data.gov.uk/dataset/3bff64e9-0691-4569-bf12-323d4e60220e/uk-house-price-index", "search"),
  r("police-uk", "Police.uk", "Street crime", ["data.police.uk"], "Open Government Licence v3", "None established", "ok", OGL, "https://data.police.uk/about/", "read"),
  r("nhs-england", "NHS England", "Health figures", ["england.nhs.uk", "digital.nhs.uk"], "Open Government Licence for public data", "None established", "ok", OGL, "https://digital.nhs.uk/data-and-information/supporting-open-data-and-transparency", "search"),
  r("gmc", "General Medical Council", "Doctor registrations", ["gmc-uk.org"], "Not established", "Data page could not be read", "unclear", "Not established", "https://www.gmc-uk.org/using-our-data", "none"),
  r("elexon", "Elexon BMRS", "Energy LIVE", ["elexon.co.uk"], "BMRS open-data licence: commercial use allowed", "None established", "ok", "Contains BMRS data © Elexon Limited copyright and database right.", "https://www.elexon.co.uk/bsc/data/balancing-mechanism-reporting-agent/copyright-licence-bmrs-data/", "search"),
  r("neso-carbon", "NESO Carbon Intensity", "Energy LIVE", ["carbonintensity.org.uk"], "CC BY 4.0", "None established", "ok", "Carbon Intensity API, CC BY 4.0", "https://carbonintensity.org.uk/", "read"),
  r("pv-live", "Sheffield Solar PV_Live", "Energy LIVE", ["solar.sheffield.ac.uk"], "CC BY 4.0", "None established", "ok", "PV_Live by Sheffield Solar, CC BY 4.0", "https://www.solar.sheffield.ac.uk/pvlive/", "read"),
  // International
  r("world-bank", "World Bank WDI", "World comparisons, defence spending", ["worldbank.org"], "CC BY 4.0 by default; some indicators carry other licences", "None established", "ok", "World Bank, CC BY 4.0, with the original provider", "https://datacatalog.worldbank.org/public-licenses", "read"),
  r("eurostat", "Eurostat", "European country figures", ["ec.europa.eu"], "Reuse allowed commercially with the source acknowledged", "None established", "ok", "Source: Eurostat", "https://ec.europa.eu/eurostat/help/copyright-notice", "search"),
  r("imf", "International Monetary Fund", "Gold reserves", ["imf.org"], "IMF data terms", "Commercial reuse needs the IMF's permission", "no", "Source: International Monetary Fund, with database name and link", "https://www.imf.org/en/about/copyright-and-terms", "read"),
  r("oecd", "OECD", "Foreign aid", ["oecd.org"], "Data terms could not be read", "—", "unclear", "Not established", "https://www.oecd.org/en/about/terms-conditions.html", "partial"),
  r("acled", "ACLED", "Optional conflict layer (no data access)", ["acleddata.com"], "ACLED licence", "Commercial bodies need a corporate licence", "no", "ACLED, with access date", "https://acleddata.com/eula", "read"),
  r("unhcr", "UNHCR", "Refugee numbers on the globe", ["unhcr.org"], "CC BY 4.0 with extra terms; some indicators excepted", "None established", "ok", "UNHCR Refugee Population Statistics Database", "https://www.unhcr.org/what-we-do/data-and-publications/data-and-statistics/terms-use-datasets", "search"),
  r("frontex", "Frontex", "Illegal-crossing detections on the globe", ["frontex.europa.eu"], "Frontex copyright", "Uses other than private use need permission", "no", "As permission specifies", "https://www.frontex.europa.eu/legal-disclaimer/", "search"),
  r("us-cbp", "US Customs and Border Protection", "Border encounters on the globe", ["cbp.gov"], "Public domain unless marked", "None established", "ok", "US Customs and Border Protection", "https://www.cbp.gov/site-policy-notices/copyright-notice", "search"),
  // Other
  r("youtube", "YouTube", "Channel feed, thumbnails, embedded players", ["youtube.com", "ytimg.com", "googleapis.com"], "YouTube API terms (not an open licence)", "Allowed on a site; may not be sold on or re-supplied", "unclear", "YouTube branding kept", "https://developers.google.com/youtube/terms/developer-policies", "read"),
  r("yougov", "YouGov", "Voting intention", ["yougov.co.uk", "yougov.com"], "CC BY-NC 4.0 with a reporting allowance", "No use in a paid data product without consent", "no", "YouGov, with a link to the original data", "https://yougov.com/about/terms/public-data-license", "search"),
  r("more-in-common", "More in Common", "Voting intention", ["moreincommon.org.uk"], "All rights reserved", "No permission established", "unclear", "Not established", "https://www.moreincommon.org.uk/voting-intention-trackers/", "partial"),
];

/** Figures held out of paid products by id, where the source address is UKStats' own (an average of polls). */
export const HELD_FROM_PAID_IDS: readonly string[] = ["uk-voting-intention"];
/** Sources not yet read at all: Public Health Scotland, the Electoral Commission, national statistics offices and central banks of the other 33 countries, US federal agencies, Statistics Canada, ABS and RBA. */
export const NOT_YET_READ = "Public Health Scotland, the Electoral Commission, national statistics offices and central banks outside the UK, US federal agencies, Statistics Canada, the Australian Bureau of Statistics and the Reserve Bank of Australia have not been read yet; they stay in paid products meanwhile because nothing read so far restricts them.";
