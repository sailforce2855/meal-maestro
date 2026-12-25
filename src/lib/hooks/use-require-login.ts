"use client";

import { useEffect } from "react";
import { useRouter } from "@/app/i18n/routing";
import { useAuth } from "@/lib/auth-context";

/** Sends visitors who are not signed in to the login page. True once signed in. */
export function useRequireLogin(returnTo: string): boolean {
  const { user, loading } = useAuth();
  const router = useRouter();
  const mustLogin = !loading && !user;

  useEffect(() => {
    if (mustLogin) router.replace(`/login?redirectTo=${returnTo}`);
  }, [mustLogin, returnTo, router]);

  return !loading && !!user;
}
