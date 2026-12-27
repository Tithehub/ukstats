import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { ShareRow } from "@/components/ShareRow";
import {
  availableDonationAddresses,
  DONATION_SUGGESTIONS,
  qrSrc,
  type DonationAddress,
} from "@/lib/donate";
import {
  DONATIONS_PAUSED as FUNDING_PAUSED,
  DONATIONS_PAUSE_MESSAGE as FUNDING_PAUSE_MESSAGE,
} from "@/lib/funding-policy";
import { FundingLegalNotice } from "@/components/FundingLegalNotice";

export const Route = createFileRoute("/support")({
  head: () => ({
    meta: [
      { title: "Support UKStats — keep the official feeds running" },
      {
        name: "description",
        content:
          "UKStats is independent and free to use. Donations are paused and crypto addresses are hidden; the statistics remain free.",
      },
      { property: "og:title", content: "Support UKStats" },
      {
        property: "og:description",
        content:
          "UKStats is independent and free to use. Donations are temporarily paused; the statistics remain free.",
      },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "https://ukstats.co.uk/support" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "canonical", href: "https://ukstats.co.uk/support" }],
  }),
  component: SupportPage,
});

interface Eip1193 {
  request: (args: { method: string; params?: unknown[] }) => Promise<unknown>;
}

function metamask(): Eip1193 | null {
  const eth = (globalThis as unknown as { ethereum?: Eip1193 }).ethereum;
  return eth ?? null;
}

function toWeiHex(amount: string): string {
  const [whole = "0", frac = ""] = amount.split(".");
  const wei = BigInt(whole) * 10n ** 18n + BigInt((frac + "0".repeat(18)).slice(0, 18) || "0");
  return "0x" + wei.toString(16);
}

function AddressCard({ a }: { a: DonationAddress }) {
  const [amount, setAmount] = useState(DONATION_SUGGESTIONS[1] ?? "0");
  const [state, setState] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  async function send() {
    if (FUNDING_PAUSED) {
      setState(FUNDING_PAUSE_MESSAGE);
      return;
    }
    const eth = metamask();
    if (!eth) {
      setState("MetaMask was not detected in this browser.");
      return;
    }
    try {
      setState("Confirm the transaction in MetaMask…");
      const accounts = (await eth.request({ method: "eth_requestAccounts" })) as string[];
      if (a.chainId) {
        try {
          await eth.request({
            method: "wallet_switchEthereumChain",
            params: [{ chainId: a.chainId }],
          });
        } catch {
          /* the user can stay on their current chain */
        }
      }
      const hash = (await eth.request({
        method: "eth_sendTransaction",
        params: [{ from: accounts[0], to: a.address, value: toWeiHex(amount) }],
      })) as string;
      setState(`Sent. Transaction ${hash.slice(0, 12)}…`);
    } catch (e) {
      setState((e as Error).message ?? "The transaction was not sent.");
    }
  }

  async function connect() {
    if (FUNDING_PAUSED) {
      setState(FUNDING_PAUSE_MESSAGE);
      return;
    }
    const eth = metamask();
    if (!eth) {
      setState("MetaMask was not detected in this browser.");
      return;
    }
    try {
      const accounts = (await eth.request({ method: "eth_requestAccounts" })) as string[];
      setState(
        `Connected ${accounts[0]?.slice(0, 8)}…${accounts[0]?.slice(-4)}. In MetaMask, choose Send and paste the ${a.label} address above (or scan the QR).`,
      );
    } catch (e) {
      setState((e as Error).message ?? "The wallet was not connected.");
    }
  }

  return (
    <article className="rounded-xl border border-night-line/60 bg-night-panel/60 p-5">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="text-sm font-semibold">{a.label}</h2>
        <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-night-muted">
          {a.network}
        </span>
      </div>
      <div className="mt-4 flex flex-wrap items-start gap-5">
        <img
          src={qrSrc(a.address)}
          alt={`QR code for the ${a.label} donation address`}
          width={110}
          height={110}
          className="rounded-md bg-white p-1"
        />
        <div className="min-w-0 flex-1">
          <code className="block break-all rounded-md bg-night px-2 py-1.5 font-mono text-[11px] text-night-fg">
            {a.address}
          </code>
          <button
            type="button"
            onClick={() => {
              void navigator.clipboard?.writeText(a.address);
              setCopied(true);
              setTimeout(() => setCopied(false), 1800);
            }}
            className="mt-2 rounded-md border border-night-line/60 px-2 py-1 font-mono text-[11px] text-night-muted hover:border-electric hover:text-electric-soft"
          >
            {copied ? "Address copied" : "Copy address"}
          </button>

          <div className="mt-4">
            {a.evm ? (
              <div className="flex flex-wrap items-center gap-1.5">
                {DONATION_SUGGESTIONS.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setAmount(s)}
                    aria-pressed={amount === s}
                    className={`rounded-md px-2 py-1 font-mono text-[11px] ${
                      amount === s
                        ? "bg-electric text-night"
                        : "border border-night-line/60 text-night-muted"
                    }`}
                  >
                    {s} {a.symbol}
                  </button>
                ))}
                <label className="sr-only" htmlFor={`amt-${a.symbol}`}>
                  Amount in {a.symbol}
                </label>
                <input
                  id={`amt-${a.symbol}`}
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  inputMode="decimal"
                  className="w-24 rounded-md border border-night-line/60 bg-night px-2 py-1 font-mono text-[11px] text-night-fg"
                />
              </div>
            ) : null}
            <button
              type="button"
              onClick={() => void (a.evm ? send() : connect())}
              className="mt-3 rounded-md bg-electric px-3 py-2 text-[12px] font-medium text-night hover:opacity-90"
            >
              {a.evm ? "Donate with MetaMask" : "Connect with MetaMask"}
            </button>
            {state ? <p className="mt-2 font-mono text-[11px] text-night-muted">{state}</p> : null}
          </div>
        </div>
      </div>
    </article>
  );
}

function SupportPage() {
  const donationAddresses = availableDonationAddresses();
  return (
    <div className="min-h-screen bg-night font-sans text-night-fg">
      <SiteHeader />
      <main className="mx-auto max-w-[900px] px-4 py-10 sm:px-6">
        <h1 className="text-2xl font-semibold tracking-tight">Support UKStats</h1>
        <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-night-muted text-pretty">
          UKStats pulls every figure live from 14 publishers, including the ONS, Home Office,
          Police.uk, HM Land Registry, MOD, MI5 / JTAC, the Met Office and the Environment Agency.
          It is free, carries no tracking and never estimates a number. You can help by sharing the
          register.
        </p>

        <section className="mt-8 space-y-4">
          {FUNDING_PAUSED ? (
            <div className="border-l-2 border-electric pl-4">
              <h2 className="text-lg font-semibold">Donations are paused</h2>
              <p role="status" className="mt-2 text-sm leading-relaxed text-night-muted">
                {FUNDING_PAUSE_MESSAGE}
              </p>
              <p className="mt-2 text-sm leading-relaxed text-night-muted">
                All crypto donation addresses, QR codes and donation buttons are hidden. Please do
                not send donations to previously shared wallet addresses.
              </p>
              <FundingLegalNotice
                tone="plain"
                className="mt-3 text-sm leading-relaxed text-night-muted"
              />
            </div>
          ) : donationAddresses.length ? (
            donationAddresses.map((a) => <AddressCard key={a.symbol + a.address} a={a} />)
          ) : (
            <div className="rounded-xl border border-dashed border-night-line/70 bg-night-panel/40 p-6">
              <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-night-muted">
                Crypto donations
              </p>
              <h2 className="mt-2 text-lg font-semibold">Wallet addresses coming soon</h2>
              <p className="mt-2 max-w-xl text-[14px] leading-relaxed text-night-muted text-pretty">
                MetaMask donations are wired up and ready. No address is shown yet because
                publishing a placeholder wallet would send funds nowhere — the real addresses go
                live here as soon as they are provided.
              </p>
            </div>
          )}
        </section>

        <section className="mt-8 rounded-xl border border-night-line/60 bg-night-panel/60 p-5">
          <h2 className="text-sm font-semibold">Other ways to help</h2>
          <p className="mt-2 text-[14px] leading-relaxed text-night-muted text-pretty">
            Sharing the register is worth as much as a donation. Every page links back to the
            official source, so anything you share can be checked at the publisher.
          </p>
          <ShareRow
            className="mt-4"
            path="/"
            title="UKStats — live UK official statistics, every figure sourced"
          />
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
