import { Catalogue } from "./catalogue";
import { Suspense } from "react";
import { LoadingGrid } from "@tcg/ui-web/components/patterns/loading-grid";
import { PublicShell } from "@tcg/ui-web/components/patterns/public-shell";

export default async function ChecklistsPage() {
  return (
    <Suspense
      fallback={<LoadingGrid label="Loading catalogues" className="p-gutter" />}
    >
      <Catalogue />
    </Suspense>
  );
}
