import { EditorialPage } from "../../../../src/components/editorial-page";

export default async function BlogPost({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return <EditorialPage kind="blog" slug={slug} />;
}
