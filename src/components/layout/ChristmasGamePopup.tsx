import { useEffect, useState } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Gamepad2 } from "lucide-react";
import thumb from "@/assets/games/aim-high-vote-lowe-christmas.jpg";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { gameEditionQuery } from "@/lib/game-edition.functions";
import {
  canShowGamePopup,
  GAME_PATH,
  GAME_POPUP_DELAY_MS,
  GAME_POPUP_PLAYED_KEY,
  GAME_POPUP_SEEN_KEY,
} from "./game-popup-policy";

function read(store: "localStorage" | "sessionStorage", key: string) {
  try {
    return window[store].getItem(key);
  } catch {
    return null;
  }
}
function write(store: "localStorage" | "sessionStorage", key: string) {
  try {
    window[store].setItem(key, "true");
  } catch {
    /* Storage may be disabled. */
  }
}

/** True while the Christmas game invitation is due on this page; the Follow-on-X popup uses it to stand aside. */
export function gamePopupDue(
  pathname: string,
  search: string,
  edition: "classic" | "christmas" | undefined,
) {
  return canShowGamePopup(
    pathname,
    search,
    edition,
    read("localStorage", GAME_POPUP_PLAYED_KEY),
    read("sessionStorage", GAME_POPUP_SEEN_KEY),
  );
}

function PageGamePrompt({ pathname, search }: { pathname: string; search: string }) {
  const [open, setOpen] = useState(false);
  const edition = useQuery(gameEditionQuery).data?.edition;

  useEffect(() => {
    if (!gamePopupDue(pathname, search, edition)) return;
    const timer = window.setTimeout(() => {
      write("sessionStorage", GAME_POPUP_SEEN_KEY);
      setOpen(true);
    }, GAME_POPUP_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [pathname, search, edition]);

  function play() {
    write("localStorage", GAME_POPUP_PLAYED_KEY);
    setOpen(false);
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="w-[calc(100%-2rem)] max-w-[380px] rounded-lg text-center sm:rounded-lg">
        <img
          src={thumb}
          alt="Aim High, Vote Lowe — Christmas Edition"
          width={1200}
          height={800}
          className="mt-4 aspect-[3/2] w-full rounded-md border border-border object-cover"
        />
        <DialogTitle className="text-2xl leading-tight tracking-normal">
          Play the Christmas edition
        </DialogTitle>
        <DialogDescription className="leading-relaxed">
          Aim High, Vote Lowe now has snow, presents for extra points and a Grinch-green boss. Top
          the leaderboard by 25 December to win the Big Christmas Present Prize. Free to play.
        </DialogDescription>
        <Button asChild>
          <Link to={GAME_PATH} onClick={play}>
            <Gamepad2 aria-hidden="true" /> Play now
          </Link>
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

export function ChristmasGamePopup() {
  const location = useRouterState({ select: (state) => state.resolvedLocation ?? state.location });
  return (
    <PageGamePrompt
      key={location.pathname}
      pathname={location.pathname}
      search={location.searchStr}
    />
  );
}
