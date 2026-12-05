import Link from "next/link";
import { connection } from "next/server";
import { auth } from "@/auth";
import { signOutAction } from "@/app/signin/actions";
import { buttonClasses } from "@/components/ui/button";

const linkClass =
  "inline-flex min-h-11 items-center font-medium text-primary underline-offset-4 hover:text-primary-hover hover:underline";

// Reads the session cookie, so it renders at request time inside <Suspense>.
export async function AccountLinks() {
  await connection();
  const session = await auth();

  if (!session?.user) {
    return (
      <>
        <Link href="/signin" className={linkClass}>
          Sign in
        </Link>
        <Link href="/signup" className={buttonClasses()}>
          Sign up
        </Link>
      </>
    );
  }

  // First name only ("Hi, Thandi"); the full name is on the profile.
  const firstName = session.user.name?.trim().split(/\s+/)[0] || "there";

  return (
    <>
      <span className="max-w-40 truncate text-muted">Hi, {firstName}</span>
      <form action={signOutAction}>
        <button type="submit" className={buttonClasses()}>
          Sign out
        </button>
      </form>
    </>
  );
}
