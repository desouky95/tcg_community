import { BrandLoader } from "@tcg/ui-web";

export default function LoadingShop() {
  return <section className="mx-auto max-w-360 px-gutter py-section" aria-busy="true"><BrandLoader className="min-h-[50vh]" label="Loading shop…" /></section>;
}
