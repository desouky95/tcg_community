import { BrandLoader } from "@tcg/ui-web/components/primitives/brand-logo";

export default function LoadingShop() {
  return <section className="mx-auto max-w-360 px-gutter py-section" aria-busy="true"><BrandLoader className="min-h-[50vh]" label="Loading shop…" /></section>;
}
