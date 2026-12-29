import Link from "next/link";
import { Badge } from "@tcg/ui-web/components/primitives/status-badge";

/** Shown on admin draft-mode previews of products hidden from shoppers. */
export function PreviewBanner({ status }: { status?: string | null }) {
  return (
    <p role="status" className="mb-5 flex flex-wrap items-center gap-3 rounded-md border border-wax-line bg-card px-4 py-3 text-sm font-semibold">
      <Badge tone="warning">Preview</Badge>
      This product is {status ?? "unpublished"} and hidden from shoppers. Purchasing is off.
      {/* No prefetch: prefetching the exit route would end the preview. */}
      <Link href="/api/preview" prefetch={false} className="focus-ring underline underline-offset-4">Exit preview</Link>
    </p>
  );
}
