import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { GameSignInGate } from "@/components/games/GameSignInGate";

/** `title` is a page heading shown to everyone, signed in or not, above the sign-up prompt. */
export function GameShell({
  children,
  back = true,
  note,
  gate = back,
  title,
}: {
  children: ReactNode;
  back?: boolean;
  note?: string;
  gate?: boolean;
  title?: string;
}) {
  return (
    <div className="min-h-screen bg-night text-night-fg">
      <SiteHeader />
      <main className="mx-auto max-w-3xl px-4 py-8">
        {back && (
          <Link to="/games" className="text-sm text-electric-soft underline">
            ← All games
          </Link>
        )}
        {title ? <h1 className="mt-4 text-3xl font-semibold tracking-tight">{title}</h1> : null}
        {gate ? <GameSignInGate subheading={Boolean(title)}>{children}</GameSignInGate> : children}
        <p className="mt-10 text-xs text-night-muted">
          {note ??
            "Free to play with a free account. Every answer is a World Bank figure exactly as published, with its year — nothing is estimated or made up."}
        </p>
      </main>
      <SiteFooter />
    </div>
  );
}
