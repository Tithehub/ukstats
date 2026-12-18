import { RegionPicker } from "./RegionPicker";
import { ReviewLinksForm } from "./ReviewLinksForm";
import { PictureUpload } from "./PictureUpload";
import { QRCodeSVG } from "qrcode.react";
import { rowRegions } from "@/lib/sponsor-regions";
import { useCallback, useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { EmbeddedCheckout, EmbeddedCheckoutProvider } from "@stripe/react-stripe-js";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/useAuth";
import { getStripe, getStripeEnvironment } from "@/lib/stripe";
import { PICTURE_SPECS, bannerFileProblem, bannerProblem, readImageSize } from "@/lib/banner-image";
import { BANNER_BUCKET, bannerObjectPath } from "@/lib/banner-paths";
import {
  createSponsorCheckout,
  createSponsorPortal,
  getMySponsorship,
  saveSponsorDetails,
} from "@/lib/sponsor.functions";
import type { SponsorPriceId } from "@/lib/sponsor-plans";
import { hasSponsorshipDetails } from "@/lib/sponsor-plans";
import { Button } from "@/components/ui/button";
import {
  SPONSORSHIP_PAUSED as FUNDING_PAUSED,
  SPONSORSHIP_PAUSE_MESSAGE as FUNDING_PAUSE_MESSAGE,
} from "@/lib/funding-policy";

const PLANS = [
  {
    key: "supporter",
    name: "Supporter",
    monthly: 5,
    yearly: 50,
    perks: [
      "Your name and link in the footer “Supported by” line on every page",
      "Listed on this page as a supporter",
      "Text line only — banner pictures come with the Sponsor plan",
    ],
  },
  {
    key: "sponsor",
    name: "Sponsor",
    monthly: 10,
    yearly: 100,
    perks: [
      "Everything in Supporter",
      "A short tagline next to your name",
      "Your own banner picture in the rotating strip",
      "Shown first in the rotation",
    ],
  },
];

const NETWORK_PLANS = [
  {
    id: "sponsor_network_title_monthly",
    name: "Network title sponsor",
    monthly: 299,
    slots: "1 slot",
    perks: [
      "Named by the presenter in every 15-minute break",
      "Your logo and own QR code on our stream and every rented backdrop",
      "Banner in the rotating strip",
    ],
  },
  {
    id: "sponsor_network_monthly",
    name: "Network sponsor",
    monthly: 99,
    slots: "Up to 10 slots",
    perks: [
      "One-at-a-time sponsor box with your own QR code",
      "On our stream and every rented backdrop",
      "Banner in the rotating strip",
    ],
  },
  {
    id: "sponsor_country_monthly",
    name: "Country sponsor",
    monthly: 49,
    slots: "1 per country",
    perks: [
      "Sponsor box on one country's backdrops and pages",
      "Your own QR code",
      "Pick your country after paying",
    ],
  },
] as const;

const field = "mt-1 w-full rounded-md border border-night-line bg-night-panel px-3 py-2";

function Checkout({ priceId, onClose }: { priceId: SponsorPriceId; onClose: () => void }) {
  const start = useServerFn(createSponsorCheckout);
  const [attemptId] = useState(() => crypto.randomUUID());
  const fetchClientSecret = async () => {
    const r = await start({
      data: {
        priceId,
        attemptId,
        environment: getStripeEnvironment(),
        returnUrl: `${window.location.origin}/advertise?checkout=done&session_id={CHECKOUT_SESSION_ID}`,
      },
    });
    if ("error" in r) throw new Error(r.error);
    return r.clientSecret;
  };
  return (
    <div className="mt-6 rounded-xl border border-night-line bg-background p-2">
      <div className="flex justify-end p-2">
        <button
          type="button"
          onClick={onClose}
          className="text-sm text-night-muted hover:text-electric-soft"
        >
          Close
        </button>
      </div>
      <EmbeddedCheckoutProvider stripe={getStripe()} options={{ fetchClientSecret }}>
        <EmbeddedCheckout />
      </EmbeddedCheckoutProvider>
    </div>
  );
}

export function MySponsorship({ environment }: { environment?: "live" | "sandbox" }) {
  const env = environment ?? getStripeEnvironment();
  const { user } = useAuth();
  const load = useServerFn(getMySponsorship);
  const save = useServerFn(saveSponsorDetails);
  const portal = useServerFn(createSponsorPortal);
  const [data, setData] = useState<Awaited<ReturnType<typeof load>> | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [bannerPath, setBannerPath] = useState<string | null | undefined>(undefined);
  const [bannerPreview, setBannerPreview] = useState<string | null>(null);
  const [bannerBusy, setBannerBusy] = useState(false);
  const [saving, setSaving] = useState(false);
  const [logoPath, setLogoPath] = useState<string | null | undefined>(undefined);
  const [streamPath, setStreamPath] = useState<string | null | undefined>(undefined);
  const [qrUrl, setQrUrl] = useState<string | undefined>(undefined);
  const [loadError, setLoadError] = useState(false);
  const refresh = useCallback(
    () =>
      load({ data: { environment: env } })
        .then((result) => {
          setData(result);
          setLoadError(false);
        })
        .catch(() => setLoadError(true)),
    [env, load],
  );
  useEffect(() => {
    refresh();
    const t = setInterval(refresh, 5000);
    const stop = setTimeout(() => clearInterval(t), 30000);
    return () => {
      clearInterval(t);
      clearTimeout(stop);
    };
  }, [refresh]);

  const savedPath = data?.sponsor?.banner_path ?? null;
  // The picture folder is private, so we ask for a short link to see it ourselves.
  useEffect(() => {
    if (!savedPath) return;
    let live = true;
    setBannerPath((p) => (p === undefined ? savedPath : p));
    supabase.storage
      .from(BANNER_BUCKET)
      .createSignedUrl(savedPath, 3600)
      .then(({ data: signed }) => {
        if (live) setBannerPreview(signed?.signedUrl ?? null);
      });
    return () => {
      live = false;
    };
  }, [savedPath]);

  async function pick(file: File | undefined) {
    setMsg(null);
    if (!file) return;
    const quick = bannerFileProblem({ name: file.name, size: file.size, type: file.type });
    if (quick) {
      setMsg(quick);
      return;
    }
    setBannerBusy(true);
    try {
      const bytes = new Uint8Array(await file.arrayBuffer());
      const problem = bannerProblem(readImageSize(bytes), bytes.length);
      if (problem) {
        setMsg(problem);
        return;
      }
      if (!user) {
        setMsg("Please sign in again, then try once more.");
        return;
      }
      const path = bannerObjectPath(user.id, file.name);
      const { error } = await supabase.storage
        .from(BANNER_BUCKET)
        .upload(path, bytes, { contentType: file.type || "image/jpeg", upsert: false });
      if (error) {
        setMsg("Couldn't upload that picture — please try again.");
        return;
      }
      setBannerPath(path);
      const { data: signed } = await supabase.storage
        .from(BANNER_BUCKET)
        .createSignedUrl(path, 3600);
      setBannerPreview(signed?.signedUrl ?? null);
      setMsg("That picture fits — save below and we'll check it and switch it on.");
    } catch {
      setMsg("Couldn't read that file — please try a different picture.");
    } finally {
      setBannerBusy(false);
    }
  }

  async function dropBanner() {
    const path = bannerPath;
    setBannerPath(null);
    setBannerPreview(null);
    if (path && path !== savedPath) {
      await supabase.storage.from(BANNER_BUCKET).remove([path]);
      setMsg("Picture removed — press Save below to finish.");
    } else {
      setMsg("Press Save below and we'll take the picture away.");
    }
  }

  if (loadError)
    return (
      <p role="alert" className="mt-8 text-overdue">
        Couldn't load your sponsorship.{" "}
        <Button variant="outline" onClick={() => void refresh()}>
          Try again
        </Button>
      </p>
    );
  if (!data) return <p className="mt-8 text-night-muted">Loading your sponsorship…</p>;
  if (!hasSponsorshipDetails(data.sponsor, data.sub))
    return (
      <p className="mt-8 text-night-muted">
        No {env === "live" ? "live" : "test"} sponsorship is linked to this account.{" "}
        <Link to="/advertise" className="text-electric-soft underline">
          Choose a sponsor plan
        </Link>
      </p>
    );
  const s = data.sponsor;
  const savedLogo = (s as { logo_path?: string | null } | null)?.logo_path ?? null;
  const savedStream = (s as { stream_path?: string | null } | null)?.stream_path ?? null;
  const savedQr = (s as { qr_url?: string | null } | null)?.qr_url ?? "";
  const qrPreview = (qrUrl ?? savedQr) || (s?.name === "Pending details" ? "" : (s?.url ?? ""));
  const status = !s
    ? "Setting up…"
    : !s.paid
      ? "Not showing — subscription ended"
      : s.approved
        ? "Live on the site"
        : s.name === "Pending details"
          ? "Add your details below"
          : "Waiting for approval";
  return (
    <section className="mt-8">
      <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-electric">
        Your sponsorship
      </p>
      <p className="mt-1 text-sm">
        Plan: <strong>{s?.plan ?? data.sub?.price_id.replace("_", " ")}</strong> · Status:{" "}
        <strong>{status}</strong>
      </p>
      <p className="mt-2 text-xs text-night-muted">
        Changes need approval before appearing on the site. Editing does not change your payment.
      </p>

      {s ? (
        <form
          className="mt-4 grid gap-3 sm:grid-cols-2"
          onSubmit={async (e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            setSaving(true);
            try {
              const r = await save({
                data: {
                  environment: env,
                  name: String(f.get("name")),
                  url: String(f.get("url")),
                  tagline: String(f.get("tagline") ?? ""),
                  regions: f.getAll("regions").map(String),
                  banner_url: "",
                  banner_path: (bannerPath === undefined ? savedPath : bannerPath) ?? "",
                  logo_path: (logoPath === undefined ? savedLogo : logoPath) ?? "",
                  stream_path: (streamPath === undefined ? savedStream : streamPath) ?? "",
                  qr_url: String(f.get("qr_url") ?? ""),
                },
              });
              setMsg(
                "error" in r
                  ? (r.error ?? "Couldn't save")
                  : "Saved — we'll check it and switch it on.",
              );
              refresh();
            } catch (err) {
              setMsg(err instanceof Error ? err.message : "Couldn't save");
            } finally {
              setSaving(false);
            }
          }}
        >
          <label className="text-sm">
            Name shown
            <input
              name="name"
              required
              maxLength={80}
              defaultValue={s.name === "Pending details" ? "" : s.name}
              className={field}
            />
          </label>
          <label className="text-sm">
            Link (https://)
            <input
              name="url"
              required
              maxLength={300}
              defaultValue={s.name === "Pending details" ? "" : s.url}
              className={field}
            />
          </label>
          <div className="text-sm sm:col-span-2">
            <label className="block">
              QR code link (optional, https://)
              <input
                name="qr_url"
                maxLength={300}
                defaultValue={savedQr}
                onChange={(e) => setQrUrl(e.target.value)}
                placeholder="Leave blank to use your website"
                className={field}
              />
            </label>
            <p className="mt-1 text-xs text-night-muted">
              Where the QR code on our live stream sends viewers — for example a special offer page.
              Blank uses your website.
            </p>
            {/^https:\/\/\S+$/.test(qrPreview) ? (
              <div className="mt-2 inline-block rounded bg-[#ffffff] p-2">
                <QRCodeSVG
                  value={qrPreview}
                  size={112}
                  level="M"
                  marginSize={2}
                  aria-label="Preview of your QR code"
                />
              </div>
            ) : null}
          </div>
          <PictureUpload
            kind="logo"
            title="Logo"
            userId={user?.id}
            saved={savedLogo}
            value={logoPath === undefined ? savedLogo : logoPath}
            onChange={setLogoPath}
          />
          <PictureUpload
            kind="stream"
            title="Live stream picture"
            userId={user?.id}
            saved={savedStream}
            value={streamPath === undefined ? savedStream : streamPath}
            onChange={setStreamPath}
          />
          <RegionPicker
            initial={rowRegions(s as { region?: string | null; regions?: string[] | null })}
          />
          {s.plan === "sponsor" ? (
            <>
              <div className="text-sm sm:col-span-2">
                <p className="font-medium">Website banner</p>
                <p className="mt-1 text-xs text-night-muted">{PICTURE_SPECS.banner.requirements}</p>
                <input
                  type="file"
                  accept=".jpg,.jpeg,.png,.webp"
                  disabled={bannerBusy}
                  onChange={(e) => void pick(e.target.files?.[0])}
                  className="mt-2 block w-full text-sm file:mr-3 file:rounded-md file:border-0 file:bg-electric file:px-3 file:py-1.5 file:text-night"
                />
                {bannerBusy ? (
                  <p className="mt-1 text-xs text-night-muted">Checking your picture…</p>
                ) : null}
                {bannerPreview ? (
                  <div className="mt-3">
                    <img
                      src={bannerPreview}
                      alt="Your banner picture"
                      width={1536}
                      height={512}
                      className="w-full rounded-md border border-night-line"
                    />
                    <Button
                      variant="link"
                      type="button"
                      onClick={() => void dropBanner()}
                      className="mt-1 text-xs text-night-muted underline"
                    >
                      Remove picture
                    </Button>
                  </div>
                ) : null}
              </div>
              <p className="text-xs text-night-muted sm:col-span-2">
                Banner pictures must be uploaded here, not linked from another website.
                {s.banner_url && !s.banner_path
                  ? " Your previous picture link needs replacing with an upload before approval."
                  : ""}
              </p>
              <label className="text-sm sm:col-span-2">
                Tagline (up to 80 characters)
                <input
                  name="tagline"
                  maxLength={80}
                  defaultValue={s.tagline ?? ""}
                  className={field}
                />
              </label>
            </>
          ) : (
            <p className="text-xs text-night-muted sm:col-span-2">
              Banner pictures and a tagline come with the Sponsor plan — upgrade any time from
              Manage subscription below.
            </p>
          )}
          <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
            <Button disabled={saving || bannerBusy} className="bg-electric text-night">
              {saving ? "Saving…" : "Save details"}
            </Button>
            {data.sub ? (
              <Button
                type="button"
                className="rounded-md border border-night-line px-4 py-2 text-sm"
                onClick={async () => {
                  const r = await portal({
                    data: { environment: env, returnUrl: window.location.href },
                  });
                  if ("error" in r) setMsg(r.error);
                  else window.open(r.url, "_blank");
                }}
              >
                Manage subscription
              </Button>
            ) : null}
            {msg ? (
              <span role="status" className="text-sm text-night-muted">
                {msg}
              </span>
            ) : null}
          </div>
        </form>
      ) : null}
      {s && s.name !== "Pending details" ? <ReviewLinksForm sponsorId={s.id} /> : null}
    </section>
  );
}

export function SponsorPlans() {
  const { signedIn, loading } = useAuth();
  const [yearly, setYearly] = useState(true);
  const [priceId, setPriceId] = useState<SponsorPriceId | null>(null);
  let ready = true;
  try {
    getStripeEnvironment();
  } catch {
    ready = false;
  }

  return (
    <div>
      {FUNDING_PAUSED ? (
        <p role="status" className="mt-4 border-l-2 border-electric pl-4 text-sm text-night-muted">
          {FUNDING_PAUSE_MESSAGE} Existing sponsors can still edit their details and manage or
          cancel their subscription.
        </p>
      ) : null}

      <div
        className="mt-4 inline-flex rounded-lg border border-night-line p-1 text-sm"
        role="group"
        aria-label="Billing period"
      >
        {[
          ["Monthly", false],
          ["Yearly — 2 months free", true],
        ].map(([l, v]) => (
          <button
            key={String(l)}
            type="button"
            aria-pressed={yearly === v}
            onClick={() => setYearly(v as boolean)}
            className={`rounded-md px-3 py-1.5 ${yearly === v ? "bg-electric text-night" : "text-night-muted"}`}
          >
            {l as string}
          </button>
        ))}
      </div>
      <ul className="mt-4 grid gap-4 sm:grid-cols-2">
        {PLANS.map((p) => {
          const id = `${p.key}_${yearly ? "yearly" : "monthly"}` as SponsorPriceId;
          return (
            <li
              key={p.key}
              className="flex flex-col rounded-xl border border-night-line bg-night-panel/50 p-5"
            >
              <p className="font-semibold">{p.name}</p>
              <p className="mt-2 text-3xl font-semibold">
                £{yearly ? p.yearly : p.monthly}
                <span className="text-sm font-normal text-night-muted">
                  /{yearly ? "year" : "month"}
                </span>
              </p>
              <ul className="mt-3 flex-1 list-disc space-y-1 pl-5 text-sm text-night-muted">
                {p.perks.map((x) => (
                  <li key={x}>{x}</li>
                ))}
              </ul>
              {FUNDING_PAUSED ? (
                <Button disabled variant="outline" className="mt-4">
                  Payments temporarily paused
                </Button>
              ) : loading ? null : !signedIn ? (
                <Link
                  to="/auth"
                  className="mt-4 rounded-md border border-electric px-4 py-2 text-center text-sm text-electric-soft"
                >
                  Sign in to choose {p.name}
                </Link>
              ) : (
                <button
                  type="button"
                  disabled={!ready}
                  onClick={() => {
                    window.__lovableEvents?.track?.("project.checkout_started", { product: id });
                    setPriceId(id);
                  }}
                  className="mt-4 rounded-md bg-electric px-4 py-2 text-sm font-medium text-night disabled:opacity-50"
                >
                  Choose {p.name}
                </button>
              )}
            </li>
          );
        })}
      </ul>
      <h3 className="mt-8 text-base font-semibold">Stream network sponsorship</h3>
      <p className="mt-1 text-sm text-night-muted">
        Shown on the UKStats live stream and on every streamer's rented backdrop — never on the
        figures.
      </p>
      <ul className="mt-4 grid gap-4 sm:grid-cols-3">
        {NETWORK_PLANS.map((p) => (
          <li
            key={p.id}
            className="flex flex-col rounded-xl border border-night-line bg-night-panel/50 p-5"
          >
            <p className="font-semibold">{p.name}</p>
            <p className="text-xs text-night-muted">{p.slots}</p>
            <p className="mt-2 text-3xl font-semibold">
              £{p.monthly}
              <span className="text-sm font-normal text-night-muted">/month</span>
            </p>
            <ul className="mt-3 flex-1 list-disc space-y-1 pl-5 text-sm text-night-muted">
              {p.perks.map((x) => (
                <li key={x}>{x}</li>
              ))}
            </ul>
            {FUNDING_PAUSED ? (
              <Button disabled variant="outline" className="mt-4">
                Payments temporarily paused
              </Button>
            ) : loading ? null : !signedIn ? (
              <Link
                to="/auth"
                className="mt-4 rounded-md border border-electric px-4 py-2 text-center text-sm text-electric-soft"
              >
                Sign in to choose
              </Link>
            ) : (
              <button
                type="button"
                disabled={!ready}
                onClick={() => {
                  window.__lovableEvents?.track?.("project.checkout_started", { product: p.id });
                  setPriceId(p.id);
                }}
                className="mt-4 rounded-md bg-electric px-4 py-2 text-sm font-medium text-night disabled:opacity-50"
              >
                Choose {p.name}
              </button>
            )}
          </li>
        ))}
      </ul>
      <p className="mt-2 text-xs text-night-muted">
        Cancel any time. Your line is checked against the rules before it appears.
      </p>
      {!FUNDING_PAUSED && priceId ? (
        <Checkout key={priceId} priceId={priceId} onClose={() => setPriceId(null)} />
      ) : null}
      {signedIn ? <MySponsorship /> : null}
    </div>
  );
}
