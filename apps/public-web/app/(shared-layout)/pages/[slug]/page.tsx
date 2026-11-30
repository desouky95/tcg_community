import { EditorialPage } from "../../../../src/components/editorial-page";

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return <EditorialPage kind="page" slug={slug} />;
}
