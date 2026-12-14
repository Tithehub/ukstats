import { useEffect, useState } from "react";
import { useRouterState } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { BarChart3 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { gameEditionQuery } from "@/lib/game-edition.functions";
import { gamePopupDue } from "./ChristmasGamePopup";
import { XIcon } from "./XIcon";
import { canShowFollowX, FOLLOW_X_DELAY_MS, FOLLOW_X_STORAGE_KEY } from "./follow-x-policy";

function PageFollowPrompt({ pathname, search }: { pathname: string; search: string }) {
  const [open, setOpen] = useState(false);
  const { data: edition, isPending } = useQuery(gameEditionQuery);

  useEffect(() => {
    // Wait until the game edition is known, then stand aside while the Christmas game invitation takes this page.
    if (isPending || gamePopupDue(pathname, search, edition?.edition)) return;
    let followed: string | null = null;
    try {
      followed = localStorage.getItem(FOLLOW_X_STORAGE_KEY);
    } catch {
      /* Storage may be disabled. */
    }
    if (!canShowFollowX(pathname, search, followed)) return;
    const timer = window.setTimeout(() => setOpen(true), FOLLOW_X_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [pathname, search, isPending, edition?.edition]);

  function follow() {
    try {
      localStorage.setItem(FOLLOW_X_STORAGE_KEY, "true");
    } catch {
      /* Still allow following if storage is disabled. */
    }
    setOpen(false);
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="w-[calc(100%-2rem)] max-w-[380px] rounded-lg text-center sm:rounded-lg">
        <div
          className="mx-auto flex items-center gap-2 text-xl font-bold text-foreground"
          aria-label="UKStats"
        >
          <BarChart3 aria-hidden="true" className="size-6 text-primary" /> UKStats
        </div>
        <DialogTitle className="text-2xl leading-tight tracking-normal">
          Get the UK's numbers first
        </DialogTitle>
        <DialogDescription className="leading-relaxed">
          Follow @ukstatsglobal for the daily stat, new ONS releases and live figures.
        </DialogDescription>
        <Button asChild className="bg-x-follow text-x-follow-foreground hover:bg-x-follow/90">
          <a
            href="https://x.com/intent/follow?screen_name=ukstatsglobal"
            target="_blank"
            rel="noopener noreferrer"
            onClick={follow}
          >
            <XIcon /> Follow on X
          </a>
        </Button>
        <Button
          variant="link"
          className="min-h-0 justify-self-center p-1 text-xs text-muted-foreground"
          onClick={() => setOpen(false)}
        >
          Maybe later
        </Button>
      </DialogContent>
    </Dialog>
  );
}

export function FollowXPopup() {
  const location = useRouterState({ select: (state) => state.resolvedLocation ?? state.location });
  return (
    <PageFollowPrompt
      key={location.pathname}
      pathname={location.pathname}
      search={location.searchStr}
    />
  );
}
