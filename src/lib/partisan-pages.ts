/** Pages that openly promote a political cause: the founder's dedication and the parody game it links to. Sponsors are never shown on them, so a sponsor is never presented as backing a party. */
const PARTISAN = ["/restore-britain", "/games/aim-high-vote-lowe", "/games/lowes-mission"];
export const isPartisanPage = (pathname: string): boolean => PARTISAN.some((p) => pathname === p || pathname.startsWith(`${p}/`));
