"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { AlertCircleIcon } from "@/components/ui/icons";
import { readJson, type ApiError } from "@/lib/api-types";

type Decision = "approved" | "rejected" | "cancelled" | "completed";

// "hidden" is only read by screen readers, so each button says which request
// it changes, e.g. "Approve request for Ladder from Sam".
const LABELS: Record<Decision, { idle: string; busy: string; hidden: string }> =
  {
    approved: { idle: "Approve", busy: "Approving…", hidden: "request for" },
    rejected: { idle: "Reject", busy: "Rejecting…", hidden: "request for" },
    cancelled: { idle: "Cancel request", busy: "Cancelling…", hidden: "for" },
    completed: { idle: "Mark as returned", busy: "Saving…", hidden: "for" },
  };

type RequestActionsProps = {
  requestId: string;
  /**
   * Owners get approved and rejected while pending, and completed once
   * approved; borrowers get cancelled.
   */
  actions: Decision[];
  /** Which request the buttons change, e.g. "Ladder from Sam" (screen readers only). */
  context: string;
  /** Where to send the member if their session has ended. */
  signInHref: string;
};

export function RequestActions({
  requestId,
  actions,
  context,
  signInHref,
}: RequestActionsProps) {
  const router = useRouter();
  const [saving, setSaving] = useState<Decision | null>(null);
  const [refreshing, startRefresh] = useTransition();
  const [error, setError] = useState("");
  // True when someone else changed the request first (409). The buttons are
  // replaced by the message, so the member sees why before the page updates.
  const [outdated, setOutdated] = useState(false);
  const busy = saving !== null || refreshing;

  async function decide(status: Decision) {
    if (busy) return;
    setSaving(status);
    setError("");
    try {
      // "Mark as returned" has its own endpoint; the other decisions share PATCH.
      const response =
        status === "completed"
          ? await fetch(`/api/requests/${requestId}/completion`, {
              method: "POST",
            })
          : await fetch(`/api/requests/${requestId}`, {
              method: "PATCH",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ status }),
            });
      if (response.status === 401) {
        window.location.assign(signInHref);
        return;
      }
      if (response.ok) {
        // Reload the dashboard data without a full page reload. The buttons
        // stay disabled until the new status is on screen.
        startRefresh(() => router.refresh());
      } else {
        const data = await readJson<ApiError>(response);
        setError(data.error ?? "The request could not be updated. Try again.");
        // e.g. "This request was already updated." or "This request has expired."
        if (response.status === 409) setOutdated(true);
      }
    } catch {
      setError(
        "The request could not be updated. Check your connection and try again.",
      );
    }
    setSaving(null);
  }

  const errorMessage = (
    <div role="alert" aria-live="assertive">
      {error && (
        <p className="flex items-center gap-2 text-sm text-error">
          <AlertCircleIcon className="shrink-0" />
          {error}
        </p>
      )}
    </div>
  );

  if (outdated) {
    return (
      <div className="flex flex-col items-start gap-2">
        {errorMessage}
        <Button
          variant="secondary"
          onClick={() => startRefresh(() => router.refresh())}
          disabled={refreshing}
        >
          {refreshing ? "Updating…" : "Show the latest status"}
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap gap-3">
        {actions.map((status) => (
          <Button
            key={status}
            variant={
              status === "approved" || status === "completed"
                ? "primary"
                : "secondary"
            }
            onClick={() => decide(status)}
            disabled={busy}
          >
            {saving === status ? LABELS[status].busy : LABELS[status].idle}
            <span className="sr-only">
              {" "}
              {LABELS[status].hidden} {context}
            </span>
          </Button>
        ))}
      </div>
      {errorMessage}
    </div>
  );
}
