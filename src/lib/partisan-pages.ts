/** Pages that openly promote a political cause: the founder's dedication and the parody game it links to. Sponsors are never shown on them, so a sponsor is never presented as backing a party. */
const PARTISAN = ["/restore-britain", "/games/aim-high-vote-lowe", "/games/lowes-mission"];
/** Pages about political or contested subjects: neutral records, but a sponsor beside them could be read as endorsing a side, so none is shown. */
const POLITICAL = [
  "/grooming-gangs-inquiry",
  "/sexual-offence-convictions-by-nationality",
  "/not-published",
  "/parties",
  "/polling",
  "/scandals",
  "/governments",
  "/online-speech",
  "/citizen-journalists",
  "/politics-explained",
];
const under = (list: string[], pathname: string) =>
  list.some((p) => pathname === p || pathname.startsWith(`${p}/`));
export const isPartisanPage = (pathname: string): boolean => under(PARTISAN, pathname);
/** Every page that carries no sponsor banner or strip. */
export const noSponsorPage = (pathname: string): boolean =>
  under(PARTISAN, pathname) || under(POLITICAL, pathname);
