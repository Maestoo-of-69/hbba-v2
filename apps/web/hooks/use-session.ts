"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { apiFetch } from "@/lib/api";
import type { User } from "@/lib/types";

type Mode = "user" | "admin" | "optional";
type SessionState = { status: "loading" | "ready" | "anonymous"; user: User | null };

/**
 * Loads the signed-in user. "user"/"admin" pages send a visitor without a
 * session to /login (and a client away from admin pages); "optional" pages
 * just render without a user.
 */
export function useSession(mode: Mode = "user"): SessionState {
  const [state, setState] = useState<SessionState>({ status: "loading", user: null });
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    let alive = true;
    apiFetch<{ user: User }>("/auth/me")
      .then(({ user }) => {
        if (!alive) return;
        if (mode === "admin" && user.role !== "ADMIN") {
          router.replace("/dashboard");
          return;
        }
        setState({ status: "ready", user });
      })
      .catch(() => {
        if (!alive) return;
        if (mode === "optional") setState({ status: "anonymous", user: null });
        else router.replace(`/login?next=${encodeURIComponent(pathname)}`);
      });
    return () => {
      alive = false;
    };
  }, [mode, router, pathname]);

  return state;
}
