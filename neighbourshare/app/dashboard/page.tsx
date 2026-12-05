import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { auth } from "@/auth";
import { IncomingRequests } from "@/components/dashboard/incoming-requests";
import { MyListings } from "@/components/dashboard/my-listings";
import { MyRequests } from "@/components/dashboard/my-requests";
import { signInPath } from "@/lib/auth/current-user";
import { getDashboard } from "@/lib/dashboard/service";
import { getDb } from "@/lib/db";
import DashboardLoading from "./loading";

export const metadata: Metadata = {
  title: "Dashboard",
  robots: { index: false, follow: false },
};

async function DashboardContent() {
  await connection();
  const session = await auth();
  const signIn = signInPath("/dashboard");
  // proxy.ts already sends signed-out visitors to sign-in; this is a backup.
  if (!session?.user?.id) redirect(signIn);

  const { listings, incoming, outgoing } = await getDashboard(
    getDb(),
    session.user.id,
  );

  return (
    <>
      <h1 className="mb-2 text-3xl font-bold">Welcome, {session.user.name}</h1>
      <p className="mb-10 text-muted">
        Your listings and every borrow request you&apos;re part of.
      </p>
      <div className="flex flex-col gap-12">
        <MyListings listings={listings} />
        <IncomingRequests
          requests={incoming}
          hasListings={listings.length > 0}
          signInHref={signIn}
        />
        <MyRequests requests={outgoing} signInHref={signIn} />
      </div>
    </>
  );
}

export default function DashboardPage() {
  return (
    <div>
      <Suspense fallback={<DashboardLoading />}>
        <DashboardContent />
      </Suspense>
    </div>
  );
}
