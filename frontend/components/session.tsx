"use client";

import { LogOut } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { AuthError, currentUser, submitAuth, type Profile } from "../lib/api";

export function useSession() {
  const [user, setUser] = useState<Profile | null>();
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active: AbortController;
    async function refresh() {
      active?.abort();
      active = new AbortController();
      const { signal } = active;
      try {
        const profile = await currentUser(signal);
        if (!signal.aborted) {
          setFailed(false);
          setUser(profile);
        }
      } catch (error) {
        if (signal.aborted) return;
        if (error instanceof AuthError && error.status === 401) {
          setFailed(false);
          setUser(null);
        } else {
          setFailed(true);
        }
      }
    }

    void refresh();
    const timer = setInterval(() => {
      if (!document.hidden) void refresh();
    }, 60_000);
    window.addEventListener("focus", refresh);
    window.addEventListener("pageshow", refresh);
    return () => {
      active.abort();
      clearInterval(timer);
      window.removeEventListener("focus", refresh);
      window.removeEventListener("pageshow", refresh);
    };
  }, []);
  return { user, setUser, failed };
}

export function Initials({ user }: { user: Profile }) {
  const initials = user.first_name.slice(0, 1) + user.last_name.slice(0, 1);
  return <span className="initials" aria-hidden>{(initials || user.username[0]).toUpperCase()}</span>;
}

export function LogoutButton() {
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);
  async function logout() {
    setPending(true);
    try {
      await submitAuth("logout");
    } catch (error) {
      if (!(error instanceof AuthError && error.status === 401)) {
        setFailed(true);
        setPending(false);
        return;
      }
    }
    window.location.replace("/");
  }

  return (
    <button type="button" className="logout" disabled={pending} onClick={logout}>
      <LogOut size={16} aria-hidden />
      <span aria-live="polite">{pending ? "Logging out…" : failed ? "Retry logout" : "Logout"}</span>
    </button>
  );
}

export function AccountNav({ user, failed }: Pick<ReturnType<typeof useSession>, "user" | "failed">) {
  return (
    <div className="account-links">
      {user ? (
        <>
          <Link href="/profile" className="profile-link">
            <Initials user={user} />
            <span><strong>{user.username}</strong>Profile</span>
          </Link>
          <LogoutButton />
        </>
      ) : user === undefined && !failed ? (
        <span role="status" className="checking-session">Checking session…</span>
      ) : (
        <>
          <Link href="/login">Log In</Link>
          <Link href="/register" className="signup-link">Sign Up</Link>
        </>
      )}
    </div>
  );
}
