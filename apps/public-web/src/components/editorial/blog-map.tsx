"use client";

import { useId, useState } from "react";
import { Button } from "@tcg/ui-web/components/primitives/button";
import { TextLink } from "@tcg/ui-web/components/primitives/text-link";
import type { BlogLocale } from "../../lib/cms/blog-path";

export function BlogMap({ query, name, locale, directionsHref }: {
  query: string;
  name: string;
  locale: BlogLocale;
  directionsHref?: string;
}) {
  const [open, setOpen] = useState(false);
  const mapId = useId();
  const arabic = locale === "ar";
  const title = arabic ? `خريطة ${name} على جوجل` : `Google map for ${name}`;
  const address = new URLSearchParams({ q: query, hl: locale, output: "embed" });
  const directions = new URLSearchParams({ api: "1", query });

  return (
    <div className="space-y-3 border-t border-wax-line pt-3">
      <Button variant="outline" aria-expanded={open} aria-controls={mapId} onClick={() => setOpen(!open)}>
        {open ? (arabic ? "اخفِ الخريطة" : "Hide map") : (arabic ? "اعرض الخريطة هنا" : "Show map here")}
      </Button>
      <div id={mapId} hidden={!open}>
        {open && (
          <iframe
            title={title}
            src={`https://www.google.com/maps?${address}`}
            referrerPolicy="no-referrer"
            loading="lazy"
            allowFullScreen
            className="block h-64 w-full rounded-lg border border-wax-line bg-muted"
          />
        )}
      </div>
      <TextLink href={directionsHref ?? `https://www.google.com/maps/search/?${directions}`} className="inline-flex min-h-11 items-center">
        {arabic ? "افتح في خرائط جوجل" : "Open in Google Maps"}
      </TextLink>
    </div>
  );
}
