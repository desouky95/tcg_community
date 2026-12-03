import { revalidatePath } from "next/cache";
import { rejectUnauthorized } from "#lib/revalidate-auth.server";

// Expires every cached page and "use cache" entry rendered under the root layout.
export async function POST(request: Request) {
  const rejected = rejectUnauthorized(request);
  if (rejected) return rejected;

  revalidatePath("/", "layout");
  return Response.json({ revalidated: "all" });
}
