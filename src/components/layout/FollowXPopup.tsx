import { useEffect, useState } from "react";
import { useRouterState } from "@tanstack/react-router";
import { ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { SOCIAL_PROFILES } from "@/lib/social-profiles";

function PageFollowPrompt() {
  const [open, setOpen] = useState(false);
  const profile = SOCIAL_PROFILES.find((item) => item.key === "x");

  useEffect(() => {
    setOpen(true);
  }, []);

  if (!profile) return null;

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent
        className="max-w-[calc(100%-2rem)] rounded-lg sm:max-w-sm"
        onInteractOutside={(event) => event.preventDefault()}
      >
        <div aria-hidden="true" className="flex size-14 items-center justify-center rounded-md bg-foreground text-3xl text-background">𝕏</div>
        <DialogTitle className="text-2xl">Follow UKStats on X</DialogTitle>
        <DialogDescription className="font-mono">{profile.handle}</DialogDescription>
        <Button asChild>
          <a href={profile.url} target="_blank" rel="noopener noreferrer" onClick={() => setOpen(false)}>
            Follow on X <ExternalLink />
          </a>
        </Button>
        <Button variant="outline" onClick={() => setOpen(false)}>Not now</Button>
      </DialogContent>
    </Dialog>
  );
}

export function FollowXPopup() {
  const pathname = useRouterState({ select: (state) => state.resolvedLocation?.pathname ?? state.location.pathname });
  return <PageFollowPrompt key={pathname} />;
}