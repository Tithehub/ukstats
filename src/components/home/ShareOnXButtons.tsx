import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { storyShareOnX, storyShareText } from "@/lib/story-share";

type Item = Parameters<typeof storyShareText>[0];

/** "Share on X" plus "Copy post text" for a credited story or work. Text comes only from story-share.ts. */
export function ShareOnXButtons({
  item,
  label = "Share this story",
  className = "",
}: {
  item: Item;
  label?: string;
  className?: string;
}) {
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState(false);
  const text = storyShareText(item);
  return (
    <div className={`flex flex-wrap items-center gap-2 border-t border-border pt-4 ${className}`}>
      <span className="mr-1 font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
        {label}
      </span>
      <a
        href={storyShareOnX(item)}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-2 rounded-md border border-white/25 bg-black px-4 py-2.5 text-sm font-bold text-white focus-visible:outline-2 focus-visible:outline-ring"
      >
        <svg viewBox="0 0 24 24" aria-hidden="true" className="size-4 fill-current">
          <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
        </svg>
        Share on X
      </a>
      <button
        type="button"
        className="inline-flex items-center gap-1.5 rounded-md border border-border px-4 py-2.5 text-sm font-bold focus-visible:outline-2 focus-visible:outline-ring"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(text);
            setCopied(true);
            setCopyError(false);
            setTimeout(() => setCopied(false), 2000);
          } catch {
            setCopyError(true);
          }
        }}
      >
        {copied ? (
          <Check className="size-4" aria-hidden="true" />
        ) : (
          <Copy className="size-4" aria-hidden="true" />
        )}
        {copied ? "Copied — paste it into X" : "Copy post text"}
      </button>
      {copyError && (
        <p
          role="alert"
          className="basis-full whitespace-pre-line break-words rounded-md border border-border p-3 text-xs text-muted-foreground"
        >
          Couldn’t copy automatically. Select and copy this text:{"\n\n"}
          {text}
        </p>
      )}
    </div>
  );
}
