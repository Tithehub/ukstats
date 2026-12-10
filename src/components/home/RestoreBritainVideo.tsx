import { useEffect, useRef, useState } from "react";
import { Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import video from "@/assets/restore-britain-home-video.mp4.asset.json";
import thumbnail from "@/assets/restore-britain-video-cover.jpg.asset.json";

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
    <section aria-labelledby="restore-video-title" className="mt-8 border-y border-border py-6">
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="restore-video-title" className="text-2xl font-bold">Restore Britain · UKStats.co.uk</h2>
        <span className="font-mono text-xs text-muted-foreground">Video · 5 minutes</span>
      </div>
      <div className="relative mx-auto aspect-video w-full max-w-4xl overflow-hidden rounded-md bg-night">
        {started ? (
          <video ref={player} src={video.url} poster={thumbnail.url} controls playsInline preload="none" tabIndex={0}
            aria-label="Restore Britain video" onError={() => setFailed(true)} className="size-full object-contain" />
        ) : (
          <>
            <img src={thumbnail.url} alt="Restore Britain and UKStats.co.uk above the white cliffs at sunset" width={1280} height={720} loading="lazy" className="size-full object-contain" />
            <Button size="lg" onClick={() => setStarted(true)} aria-label="Play Restore Britain video"
              className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 gap-3 border border-night-fg/30 bg-night text-night-fg shadow-lg hover:bg-night/90 [&_svg]:size-6">
              <Play aria-hidden="true" />Play video
            </Button>
          </>
        )}
      </div>
      {failed && <p role="alert" className="mt-3 text-sm text-muted-foreground">The video could not load. <a href={video.url} className="underline" target="_blank" rel="noopener noreferrer">Open the video directly</a>.</p>}
    </section>
  );
}