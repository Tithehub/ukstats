import { placeName, rowRegions } from "@/lib/sponsor-regions";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { listSponsorsAdmin, setEnquiryStatus, setSponsorApproval } from "@/lib/sponsor.functions";
import { QUOTE_STATES } from "@/lib/quote";
import { listReviewLinksAdmin, setReviewLinkStatus } from "@/lib/review-links.functions";
import { REVIEW_LABELS, type ReviewPlatform } from "@/lib/review-links";
import { useState } from "react";

export function SponsorsPanel() {
  const list = useServerFn(listSponsorsAdmin);
  const approve = useServerFn(setSponsorApproval);
  const setStatus = useServerFn(setEnquiryStatus);
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ["sponsors-admin"], queryFn: () => list() });
  const sponsors = q.data?.sponsors ?? [];
  const enquiries = q.data?.enquiries ?? [];
  const listLinks = useServerFn(listReviewLinksAdmin);
  const setLink = useServerFn(setReviewLinkStatus);
  const links =
    useQuery({ queryKey: ["review-links-admin"], queryFn: () => listLinks() }).data ?? [];
  const nameOf = new Map(sponsors.map((s) => [s.id, s.name]));
  const [approvalError, setApprovalError] = useState<string | null>(null);
  return (
    <section className="mt-8">
      <h2 className="text-xl font-semibold">Sponsors ({sponsors.length})</h2>
      <p className="mt-1 text-sm text-night-muted">
        Paid lines only show after you approve them. Check the name and link follow the rules.
      </p>
      {approvalError && (
        <p role="alert" className="mt-2 text-sm text-destructive">
          {approvalError}
        </p>
      )}
      <ul className="mt-3 divide-y divide-night-line rounded-xl border border-night-line">
        {sponsors.length === 0 ? (
          <li className="px-4 py-3 text-sm text-night-muted">No sponsors yet.</li>
        ) : null}
        {sponsors.map((s) => (
          <li key={s.id} className="flex flex-wrap items-start gap-3 px-4 py-3 text-sm">
            <div className="min-w-0 flex-1">
              <p className="font-medium">
                {s.name}
                {s.tagline ? ` — ${s.tagline}` : ""}{" "}
                <span className="font-mono text-xs text-night-muted">
                  [
                  {rowRegions(s as { region?: string | null; regions?: string[] | null })
                    .map(placeName)
                    .join(", ")}
                  ]
                </span>
              </p>
              <a
                href={s.url}
                target="_blank"
                rel="noopener noreferrer"
                className="break-all text-electric-soft"
              >
                {s.url}
              </a>
              <p className="font-mono text-[11px] text-night-muted">
                {s.plan ?? "manual"} ·{" "}
                {s.environment === "sandbox"
                  ? "test"
                  : s.environment === "live"
                    ? "real"
                    : "no test/real flag — won't show"}{" "}
                · {s.paid ? "paid" : "not paid"} · {s.approved ? "approved" : "awaiting approval"}
              </p>
              {s.banner_link ? (
                <img
                  src={s.banner_link}
                  alt={`${s.name} banner`}
                  width={1536}
                  height={512}
                  className="mt-2 w-full max-w-[420px] rounded-md border border-night-line"
                />
              ) : s.banner_url ? (
                <p className="mt-1 break-all font-mono text-[11px] text-night-muted">
                  banner: {s.banner_url}
                </p>
              ) : null}
            </div>
            <button
              type="button"
              disabled={s.name === "Pending details"}
              onClick={async () => {
                setApprovalError(null);
                try {
                  const result = await approve({ data: { id: s.id, approved: !s.approved } });
                  if ("error" in result) setApprovalError(result.error);
                  await qc.invalidateQueries({ queryKey: ["sponsors-admin"] });
                } catch {
                  setApprovalError("Couldn't review that sponsor. Please try again.");
                }
              }}
              className="rounded-md border border-night-line px-3 py-1.5 disabled:opacity-50"
            >
              {s.approved ? "Turn off" : "Approve"}
            </button>
          </li>
        ))}
      </ul>
      <h3 className="mt-6 font-semibold">
        Review links ({links.filter((l) => l.status === "pending").length} waiting)
      </h3>
      <p className="mt-1 text-sm text-night-muted">
        Open each link and check it is the sponsor's own review page before approving.
      </p>
      <ul className="mt-2 divide-y divide-night-line rounded-xl border border-night-line text-sm">
        {links.length === 0 ? <li className="px-4 py-3 text-night-muted">None yet.</li> : null}
        {links.map((l) => (
          <li key={l.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
            <div className="min-w-0 flex-1">
              <p className="font-medium">
                {nameOf.get(l.sponsor_id) ?? "Sponsor"} ·{" "}
                {REVIEW_LABELS[l.platform as ReviewPlatform] ?? l.platform}{" "}
                <span className="font-mono text-xs text-night-muted">[{l.status}]</span>
              </p>
              <a
                href={l.url}
                target="_blank"
                rel="noopener noreferrer nofollow"
                className="break-all text-electric-soft"
              >
                {l.url}
              </a>
            </div>
            {(["approved", "rejected"] as const).map((st) => (
              <button
                key={st}
                type="button"
                disabled={l.status === st}
                onClick={async () => {
                  await setLink({ data: { id: l.id, status: st } });
                  qc.invalidateQueries({ queryKey: ["review-links-admin"] });
                }}
                className="rounded-md border border-night-line px-3 py-1.5 disabled:opacity-50"
              >
                {st === "approved" ? "Approve" : "Reject"}
              </button>
            ))}
          </li>
        ))}
      </ul>
      <h3 className="mt-6 font-semibold">Enquiries and quote requests ({enquiries.length})</h3>
      <p className="mt-1 text-sm text-night-muted">
        The status is for you only. Customer names are never shown on the site.
      </p>
      <ul className="mt-2 divide-y divide-night-line rounded-xl border border-night-line text-sm">
        {enquiries.length === 0 ? <li className="px-4 py-3 text-night-muted">None yet.</li> : null}
        {enquiries.map((e) => (
          <li key={e.id} className="px-4 py-3">
            <p className="font-medium">
              {e.company} · {e.name} ·{" "}
              <a className="text-electric-soft" href={`mailto:${e.email}`}>
                {e.email}
              </a>
            </p>
            {e.message ? (
              <p className="mt-1 whitespace-pre-line text-night-muted">{e.message}</p>
            ) : null}
            <label className="mt-2 flex flex-wrap items-center gap-2 text-xs text-night-muted">
              Status
              <select
                value={QUOTE_STATES.some(([k]) => k === e.status) ? e.status : "new"}
                onChange={(ev) => {
                  setApprovalError(null);
                  setStatus({ data: { id: e.id, status: ev.target.value } })
                    .then(() => qc.invalidateQueries({ queryKey: ["sponsors-admin"] }))
                    .catch(() => setApprovalError("The status could not be saved."));
                }}
                className="min-h-11 rounded-md border border-night-line bg-night px-2 text-sm text-night-fg"
              >
                {QUOTE_STATES.map(([k, label]) => (
                  <option key={k} value={k}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
          </li>
        ))}
      </ul>
    </section>
  );
}
