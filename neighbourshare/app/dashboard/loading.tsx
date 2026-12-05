export default function DashboardLoading() {
  return (
    <div className="py-6">
      <p role="status" className="text-muted">
        Loading your dashboard…
      </p>
      <div aria-hidden="true" className="mt-4 grid gap-4 sm:grid-cols-2">
        <div className="h-32 rounded-lg border border-border bg-surface" />
        <div className="h-32 rounded-lg border border-border bg-surface" />
      </div>
    </div>
  );
}
