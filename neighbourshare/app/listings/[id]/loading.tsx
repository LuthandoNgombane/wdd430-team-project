export default function ListingLoading() {
  return (
    <div className="py-6">
      <p role="status" className="text-muted">
        Loading listing details…
      </p>
      <div aria-hidden="true" className="mt-4 grid gap-8 lg:grid-cols-2">
        <div className="aspect-[4/3] rounded-lg border border-border bg-surface" />
        <div className="aspect-[4/3] rounded-lg border border-border bg-surface" />
      </div>
    </div>
  );
}
