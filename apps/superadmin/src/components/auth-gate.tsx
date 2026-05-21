"use client";

import * as React from "react";
import { usePathname, useRouter } from "next/navigation";

import { getToken } from "@/lib/auth";
import { AppShell } from "@/components/app-shell";

const PUBLIC_PATHS = new Set<string>(["/login", "/register"]);
const POST_LOGIN_PATH = "/dashboard";

export function AuthGate({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [authorized, setAuthorized] = React.useState(false);

  React.useEffect(() => {
    const token = getToken();
    const isPublic = PUBLIC_PATHS.has(pathname);

    if (!token && !isPublic) {
      setAuthorized(false);
      router.replace("/login");
      return;
    }
    if (token && isPublic) {
      setAuthorized(false);
      router.replace(POST_LOGIN_PATH);
      return;
    }
    setAuthorized(true);
  }, [pathname, router]);

  if (!authorized) return null;
  if (PUBLIC_PATHS.has(pathname)) return <>{children}</>;
  return <AppShell>{children}</AppShell>;
}
