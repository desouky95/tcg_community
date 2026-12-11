export default function BlogLoading() {
  return (
    <div aria-busy="true" className="mx-auto max-w-[68ch] space-y-5 px-gutter py-12 sm:py-20">
      <div aria-hidden="true" className="h-12 w-4/5 rounded-lg bg-muted motion-safe:animate-pulse" />
      <div aria-hidden="true" className="h-5 w-1/3 rounded bg-muted motion-safe:animate-pulse" />
      <div aria-hidden="true" className="h-32 rounded-xl bg-muted motion-safe:animate-pulse" />
    </div>
  );
}
