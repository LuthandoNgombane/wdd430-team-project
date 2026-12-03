import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { connection } from 'next/server';
import { Suspense } from 'react';
import { auth } from '@/auth';
import { buttonClasses } from '@/components/ui/button';
import DashboardLoading from './loading';

export const metadata: Metadata = { title: 'Dashboard' };

async function DashboardContent() {
  await connection(); 
  const session = await auth();
  if (!session?.user) redirect('/signin?callbackUrl=/dashboard');

  return (
    <>
      <h1 className="mb-2 text-3xl font-bold">Welcome, {session.user.name}</h1>
      <div className="mt-6 rounded-lg border border-border bg-surface px-6 py-10 text-center">
        <h2 className="text-xl font-semibold">Get started with NeighbourShare</h2>
        <p className="mt-2 text-muted">
          Find an item to borrow or share something with your neighbors.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link href="/listings" className={buttonClasses()}>
            Browse listings
          </Link>
          <Link href="/listings/new" className={buttonClasses('secondary')}>
            Add a listing
          </Link>
        </div>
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