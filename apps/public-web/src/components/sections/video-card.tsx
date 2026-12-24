"use client";

import { Play } from "lucide-react";
import { useEffect, useRef, useState } from "react";

const youtube = (id?: string | null) => (id ? `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}?autoplay=1` : undefined);
const EMBEDS: Record<string, (url: URL) => string | undefined> = {
  "youtu.be": (url) => youtube(url.pathname.slice(1)),
  "youtube.com": (url) => youtube(url.searchParams.get("v") ?? url.pathname.match(/^\/(?:shorts|embed)\/([\w-]+)/)?.[1]),
  "instagram.com": (url) => {
    const id = url.pathname.match(/^\/(?:reel|p)\/([\w-]+)/)?.[1];
    return id ? `https://www.instagram.com/reel/${encodeURIComponent(id)}/embed` : undefined;
  },
  "tiktok.com": (url) => {
    const id = url.pathname.match(/\/video\/(\d+)/)?.[1];
    return id ? `https://www.tiktok.com/embed/v2/${id}` : undefined;
  },
};

/** YouTube, Instagram and TikTok only; anything else stays a plain link. */
function embedUrl(raw: string) {
  const url = URL.canParse(raw) ? new URL(raw) : null;
  if (url?.protocol !== "https:") return undefined;
  return EMBEDS[url.hostname.replace(/^(www|m)\./, "")]?.(url);
}

/** A 9:16 reel tile. Shows only the poster until tapped, so no third-party script loads with the page. */
export function VideoCard({ url, poster, title, subtitle, playLabel }: { url: string; poster?: string; title: string; subtitle?: string; playLabel: string }) {
  const [playing, setPlaying] = useState(false);
  const player = useRef<HTMLIFrameElement>(null);
  // The play button unmounts on click; hand keyboard focus to the player so it is not dropped to the page.
  useEffect(() => {
    if (playing) player.current?.focus();
  }, [playing]);
  const embed = embedUrl(url);
  const frame = "relative isolate grid aspect-[9/16] w-full content-end overflow-hidden rounded-[14px] bg-deep-ink-950 text-paper-50";
  if (playing && embed)
    return <iframe ref={player} src={embed} title={title} className={`${frame} border-0`} allow="autoplay; encrypted-media; picture-in-picture" allowFullScreen />;
  const body = (
    <>
      {poster && <img src={poster} alt="" loading="lazy" className="absolute inset-0 -z-20 size-full object-cover opacity-85" />}
      <span aria-hidden="true" className="absolute inset-0 -z-10 bg-[linear-gradient(180deg,rgb(8_8_8/0)_50%,rgb(8_8_8/0.9))]" />
      <span aria-hidden="true" className="absolute top-1/2 left-1/2 grid size-14 -translate-1/2 place-items-center rounded-full bg-paper-50/90 text-primary-700 transition-[scale] duration-300 group-hover:scale-110 motion-reduce:transition-none">
        <Play className="size-5 translate-x-px fill-current" />
      </span>
      <span className="block p-4 text-start">
        <span className="block font-display text-[0.9375rem] leading-[1.3] font-semibold">{title}</span>
        {subtitle && <span className="mt-1 block text-[13px] text-paper-50/70">{subtitle}</span>}
      </span>
    </>
  );
  return embed ? (
    <button type="button" onClick={() => setPlaying(true)} aria-label={`${playLabel}: ${title}`} className={`group focus-ring ${frame}`}>{body}</button>
  ) : (
    <a href={url} target="_blank" rel="noopener noreferrer" aria-label={`${playLabel}: ${title}`} className={`group focus-ring ${frame}`}>{body}</a>
  );
}
