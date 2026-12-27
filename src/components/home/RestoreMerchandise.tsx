import { Link } from "@tanstack/react-router";
import { ExternalLink, ShoppingBag } from "lucide-react";
import { Button } from "@/components/ui/button";
import cap from "@/assets/restore-britain-vintage-cap.png.asset.json";
import { ShareOnXButtons } from "@/components/home/ShareOnXButtons";
import { MERCHANDISE_SHARE } from "@/lib/story-share";

export function RestoreMerchandise() {
  return (
    <section
      aria-labelledby="restore-merchandise-title"
      className="mt-8 border-y-2 border-primary py-5 sm:py-6"
    >
      <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
        <a
          href="https://restorebritainmerchandise.org/"
          target="_blank"
          rel="noopener noreferrer"
          className="shrink-0 self-start rounded-md focus-visible:outline-2 focus-visible:outline-ring"
        >
          <img
            src={cap.url}
            alt="Restore Britain vintage cap from the merchandise shop"
            width={640}
            height={459}
            loading="lazy"
            className="h-36 w-52 rounded-md object-contain sm:h-44 sm:w-60"
          />
        </a>
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-primary">
            <ShoppingBag className="size-4" aria-hidden="true" />
            Support Restore Britain
          </p>
          <h2 id="restore-merchandise-title" className="mt-2 text-2xl font-black">
            Official Restore Britain merchandise
          </h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Shop caps, clothing, badges and more from the Restore Britain merchandise shop.
          </p>
          <Button asChild className="mt-4">
            <a
              href="https://restorebritainmerchandise.org/"
              target="_blank"
              rel="noopener noreferrer"
            >
              Shop Restore Britain merchandise
              <ExternalLink aria-hidden="true" />
            </a>
          </Button>
          <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
            External shop. UKStats earns nothing from these sales and is not responsible for orders,
            delivery or returns.{" "}
            <Link to="/terms" className="underline">
              Terms &amp; Conditions
            </Link>
          </p>
          <ShareOnXButtons
            item={MERCHANDISE_SHARE}
            label="Share the merchandise"
            className="mt-4"
          />
        </div>
      </div>
    </section>
  );
}
