"use client";

import { useEffect, useRef, useState } from "react";
import { resizedImage } from "../../../../src/lib/images";

/** Navy banner when an image exists; plain title and description otherwise. */
export function ListingHeader({
  title,
  description,
  image,
}: {
  title: string;
  description?: string;
  image?: string;
}) {
  const [failed, setFailed] = useState(false);
  const ref = useRef<HTMLImageElement>(null);
  // An image can fail before hydration, when onError is not attached yet.
  useEffect(() => {
    if (ref.current?.complete && !ref.current.naturalWidth) setFailed(true);
  }, []);
  const banner = !!image && !failed;

  const text = (
    <>
      <h1 className="text-balance font-display text-[clamp(1.75rem,5vw,3.5rem)] font-semibold leading-[1.05] tracking-tight wrap-anywhere">
        {title}
      </h1>
      {description && (
        <p
          className={`mt-3 max-w-[65ch] leading-relaxed ${banner ? "text-white/90" : "text-brand-ink-muted"}`}
        >
          {description}
        </p>
      )}
    </>
  );

  if (!banner) return <header>{text}</header>;

  return (
    <header className="grid min-h-36 grid-cols-[minmax(0,3fr)_minmax(0,2fr)] overflow-hidden rounded-xl bg-primary-500 text-white sm:min-h-56">
      <div className="self-center p-5 sm:p-8">{text}</div>
      <div className="relative">
        <span
          aria-hidden="true"
          className="absolute inset-0 bg-accent-500 [clip-path:polygon(45%_0,100%_0,100%_100%,0_100%)] rtl:-scale-x-100"
        />
        <span
          aria-hidden="true"
          className="absolute end-4 top-4 size-6 bg-signature-lime-500 [clip-path:polygon(50%_0,61%_37%,100%_50%,61%_63%,50%_100%,39%_63%,0_50%,39%_37%)]"
        />
        <img
          ref={ref}
          {...resizedImage(image, "40vw")}
          alt=""
          fetchPriority="high"
          onError={() => setFailed(true)}
          className="absolute inset-3 h-[calc(100%-1.5rem)] w-[calc(100%-1.5rem)] object-contain"
        />
      </div>
    </header>
  );
}
