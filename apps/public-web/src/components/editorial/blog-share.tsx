"use client";

import { Check, Link2, Share2 } from "lucide-react";
import { useEffect, useState } from "react";
import { siFacebook, siWhatsapp, siX } from "simple-icons";

const copy = {
  en: { heading: "Share this post", native: "Share…", copy: "Copy link", copied: "Link copied", failed: "Couldn't copy. Copy the address bar instead.", on: (n: string) => `Share on ${n} (opens in a new tab)` },
  ar: { heading: "شارك المقال", native: "مشاركة…", copy: "نسخ الرابط", copied: "تم نسخ الرابط", failed: "تعذّر النسخ. انسخ الرابط من شريط العنوان.", on: (n: string) => `شارك على ${n} (تفتح في نافذة جديدة)` },
};

const control =
  "inline-flex size-11 items-center justify-center rounded-md border border-wax-line text-primary-500 transition-colors duration-200 ease-out hover:border-primary-500 hover:bg-primary-500 hover:text-paper-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-discovery-600";

export function BlogShare({ path, title, locale }: { path: string; title: string; locale: "en" | "ar" }) {
  const t = copy[locale];
  // The server can't know the request origin when NEXT_PUBLIC_STOREFRONT_URL is unset, so the browser fills it in.
  const [url, setUrl] = useState(process.env.NEXT_PUBLIC_STOREFRONT_URL ? new URL(path, process.env.NEXT_PUBLIC_STOREFRONT_URL).toString() : path);
  const [canShare, setCanShare] = useState(false);
  const [status, setStatus] = useState<"" | "copied" | "failed">("");

  useEffect(() => {
    setUrl(new URL(path, window.location.origin).toString());
    setCanShare(typeof navigator.share === "function");
  }, [path]);

  useEffect(() => {
    if (!status) return;
    const timer = setTimeout(() => setStatus(""), 3000);
    return () => clearTimeout(timer);
  }, [status]);

  const networks = [
    { icon: siFacebook, href: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}` },
    { icon: siX, href: `https://x.com/intent/post?url=${encodeURIComponent(url)}&text=${encodeURIComponent(title)}` },
    { icon: siWhatsapp, href: `https://wa.me/?text=${encodeURIComponent(`${title} ${url}`)}` },
  ];

  return (
    <section aria-labelledby="blog-share-heading" className="mx-auto mt-14 flex max-w-[68ch] flex-wrap items-center gap-x-6 gap-y-4 border-t border-wax-line pt-8">
      <h2 id="blog-share-heading" className="font-display text-base font-semibold">{t.heading}</h2>
      <ul className="flex flex-wrap items-center gap-2">
        {canShare && (
          <li>
            <button type="button" className={control} aria-label={t.native} onClick={() => navigator.share({ title, url }).catch(() => {})}>
              <Share2 aria-hidden="true" className="size-5" />
            </button>
          </li>
        )}
        {networks.map(({ icon, href }) => (
          <li key={icon.slug}>
            <a href={href} target="_blank" rel="noopener noreferrer" className={control} aria-label={t.on(icon.title)}>
              <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5 fill-current">
                <path d={icon.path} />
              </svg>
            </a>
          </li>
        ))}
        <li>
          <button
            type="button"
            className={control}
            aria-label={t.copy}
            onClick={() => navigator.clipboard.writeText(url).then(() => setStatus("copied"), () => setStatus("failed"))}
          >
            {status === "copied" ? <Check aria-hidden="true" className="size-5" /> : <Link2 aria-hidden="true" className="size-5" />}
          </button>
        </li>
      </ul>
      <p role="status" className="text-sm text-muted-foreground">
        {status && t[status]}
      </p>
    </section>
  );
}
