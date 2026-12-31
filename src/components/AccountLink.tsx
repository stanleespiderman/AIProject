"use client";

import Link from "next/link";
import { useAuth } from "@/lib/auth";
import { cloudEnabled } from "@/lib/supabase/client";

/** Home-screen entry to the account page: "Sign in" or the user's initial. Hidden when accounts aren't configured. */
export function AccountLink() {
  const { status, user } = useAuth();
  if (!cloudEnabled) return null;

  if (status === "in" && user) {
    const name = (user.user_metadata?.display_name as string | undefined) || user.email || "?";
    return (
      <Link
        href="/account"
        aria-label="Your account"
        className="grid size-10 place-items-center rounded-md bg-chalk font-display text-lg font-extrabold text-slate uppercase"
      >
        {name.charAt(0)}
      </Link>
    );
  }
  return (
    <Link
      href="/account"
      className={`-mr-2 inline-flex min-h-11 items-center px-2 text-sm font-semibold text-chalk underline-offset-4 hover:underline ${status === "loading" ? "opacity-0" : ""}`}
    >
      Sign in
    </Link>
  );
}
