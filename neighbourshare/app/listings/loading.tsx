export default function BrowseLoading() {
  return (
    <div className="py-6">
      <p role="status" className="text-muted">
        Loading listings…
      </p>
      <div
        aria-hidden="true"
        className="mt-4 grid gap-6 sm:grid-cols-2 lg:grid-cols-4"
      >
        <div className="aspect-[4/3] rounded-lg border border-border bg-surface" />
        <div className="aspect-[4/3] rounded-lg border border-border bg-surface" />
        <div className="aspect-[4/3] rounded-lg border border-border bg-surface" />
        <div className="aspect-[4/3] rounded-lg border border-border bg-surface" />
      </div>
    </div>
  );
}
