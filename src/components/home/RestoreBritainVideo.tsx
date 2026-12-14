import { useEffect, useRef, useState } from "react";
import { Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import video from "@/assets/restore-britain-home-video.mp4.asset.json";
import thumbnail from "@/assets/restore-britain-dedication-cover.jpg.asset.json";

export function RestoreBritainVideo() {
  const [started, setStarted] = useState(false);
  const [failed, setFailed] = useState(false);
  const player = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (!started || !player.current) return;
    player.current.focus();
    void player.current.play().catch(() => {
      // Native controls remain available if the browser blocks playback.
    });
  }, [started]);

  return (
    <section aria-labelledby="restore-video-title" className="mt-6 border-b border-border pb-6">
      <div className="mx-auto mb-3 flex max-w-4xl flex-wrap items-center justify-between gap-2">
        <h2 id="restore-video-title" className="text-lg font-bold sm:text-xl">
          Restore Britain
        </h2>
        <span className="font-mono text-xs text-muted-foreground">Watch · 5 min</span>
      </div>
      <div className="relative mx-auto aspect-video w-full max-w-4xl overflow-hidden rounded-md bg-night">
        {started ? (
          <video
            ref={player}
            src={video.url}
            poster={thumbnail.url}
            controls
            playsInline
            preload="none"
            tabIndex={0}
            aria-label="Restore Britain video"
            onError={() => setFailed(true)}
            className="size-full object-contain"
          />
        ) : (
          <>
            <img
              src={thumbnail.url}
              alt="Restore Britain logo over white cliffs at sunset"
              width={1280}
              height={720}
              loading="lazy"
              className="size-full object-contain"
            />
            <Button
              size="icon"
              onClick={() => setStarted(true)}
              aria-label="Play Restore Britain video"
              title="Play video"
              className="absolute left-1/2 top-1/2 size-16 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-night-fg/60 bg-night/90 text-night-fg shadow-lg hover:bg-night sm:size-20 [&_svg]:size-7 sm:[&_svg]:size-8"
            >
              <Play aria-hidden="true" className="ml-1" />
            </Button>
          </>
        )}
      </div>
      {failed && (
        <p role="alert" className="mt-3 text-sm text-muted-foreground">
          The video could not load.{" "}
          <a href={video.url} className="underline" target="_blank" rel="noopener noreferrer">
            Open the video directly
          </a>
          .
        </p>
      )}
    </section>
  );
}
