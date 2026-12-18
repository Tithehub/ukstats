import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { V2_NAV, type V2NavItem } from "@/lib/v2-nav";

/** One control-centre destination as an ordinary link, whatever kind of page it opens. */
export function GoLink({
  item,
  className,
  onGo,
  children,
}: {
  item: V2NavItem;
  className?: string;
  onGo?: () => void;
  children?: ReactNode;
}) {
  const p = { className, onClick: onGo, children: children ?? item.label };
  if (item.category)
    return <Link to="/register" search={{ category: item.category, q: undefined }} {...p} />;
  if (item.metricId && item.to === "/explained/$metricId")
    return <Link to="/explained/$metricId" params={{ metricId: item.metricId }} {...p} />;
  if (item.metricId)
    return <Link to="/history/$metricId" params={{ metricId: item.metricId }} {...p} />;
  if (item.section && item.to === "/live/$section/watch")
    return <Link to="/live/$section/watch" params={{ section: item.section }} {...p} />;
  if (item.section && item.to === "/live/$section/broadcast")
    return <Link to="/live/$section/broadcast" params={{ section: item.section }} {...p} />;
  if (item.section) return <Link to="/live/$section" params={{ section: item.section }} {...p} />;
  if (item.country) return <Link to="/$country" params={{ country: item.country }} {...p} />;
  if (item.region) return <Link to="/regions/$slug" params={{ slug: item.region }} {...p} />;
  if (item.game) return <Link to="/games/$game" params={{ game: item.game }} {...p} />;
  return <Link to={item.to} {...p} />;
}

export const SITE_LINKS_ID = "site-links";
/** The control centre's own list of pages, sent with the page itself so search engines and visitors without JavaScript can reach every section. It stays closed (like any menu) until the menu button opens the same list; with scripts off it shows as a plain list. */
export function SiteLinks() {
  return (
    <>
      {/* Closed like any menu; a plain rule rather than the hidden attribute, so the no-script rule below can open it. */}
      <style dangerouslySetInnerHTML={{ __html: `#${SITE_LINKS_ID}{display:none}` }} />
      <nav id={SITE_LINKS_ID} aria-label="Site">
        <h2>UKStats — every section</h2>
        {V2_NAV.map((g) => (
          <section key={g.id}>
            <h3>{g.name}</h3>
            <ul>
              {g.items.map((it) => (
                <li key={it.label}>
                  <GoLink item={it} />
                </li>
              ))}
            </ul>
          </section>
        ))}
      </nav>
      <noscript
        dangerouslySetInnerHTML={{
          __html: `<style>#${SITE_LINKS_ID}{display:block;position:fixed;inset:auto 0 0 0;z-index:60;max-height:55vh;overflow:auto;padding:12px 16px;background:#051D3F;color:#fff;font:14px/1.5 system-ui,sans-serif}#${SITE_LINKS_ID} a{color:#fff;display:inline-block;padding:6px 0}#${SITE_LINKS_ID} ul{list-style:none;margin:0 0 8px;padding:0;columns:14rem}#${SITE_LINKS_ID} h2,#${SITE_LINKS_ID} h3{margin:8px 0 4px;font-size:13px;text-transform:uppercase;letter-spacing:.1em}</style>`,
        }}
      />
    </>
  );
}
