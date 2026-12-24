import { getImageProps } from "next/image";

// Mirrors `images.remotePatterns` in next.config.ts; other hosts (local dev) keep the original URL.
const optimizable = /^https:\/\/(?:(?:[a-z0-9-]+\.)+digitaloceanspaces\.com\/|api\.next-pull\.com\/api\/v1\/cards\/\d+\/image\b)/i;

/** `src`, `srcSet` and `sizes` for a resized AVIF/WebP copy of an uploaded image. `sizes` is the rendered width, e.g. `"50vw"`. */
export function resizedImage(src: string, sizes: string) {
  if (!optimizable.test(src)) return { src };
  const { props } = getImageProps({ src, alt: "", fill: true, sizes });
  return { src: props.src, srcSet: props.srcSet, sizes: props.sizes };
}

/** Card artwork: two columns on phones, three or four from `lg`. */
export const CARD_SIZES = "(min-width: 1024px) 25vw, 50vw";

/** `image` and `imageProps` for a ui-web product card. */
export function cardImage(src: string | null | undefined) {
  if (!src) return { image: src, imageProps: {} };
  const { src: image, srcSet, sizes } = resizedImage(src, CARD_SIZES);
  return { image, imageProps: { srcSet, sizes } };
}
