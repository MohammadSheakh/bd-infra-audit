"use client";

import * as React from "react";
import Link from "next/link";
import { ShieldCheck, LogIn, LogOut, FileText, Settings, ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  apiClient,
  clearAuthSession,
  setAuthSession,
  USER_STORAGE_KEY,
} from "@/lib/api-client";

interface SessionUser {
  email: string;
  name?: string;
  role?: string;
}

export function Navbar() {
  const [user, setUser] = React.useState<SessionUser | null>(null);
  const [showLogin, setShowLogin] = React.useState(false);
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);
  const [loading, setLoading] = React.useState(false);

  const syncUser = React.useCallback(() => {
    if (typeof window === "undefined") return;
    try {
      const raw = window.localStorage.getItem(USER_STORAGE_KEY);
      setUser(raw ? JSON.parse(raw) : null);
    } catch {
      setUser(null);
    }
  }, []);

  React.useEffect(() => {
    syncUser();
    window.addEventListener("infraaudit-auth-changed", syncUser);
    return () => window.removeEventListener("infraaudit-auth-changed", syncUser);
  }, [syncUser]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await apiClient<{
        accessToken: string;
        user: SessionUser;
      }>("/auth/login", {
        method: "POST",
        body: JSON.stringify({ email: email.trim(), password }),
      });
      setAuthSession(res.accessToken, res.user);
      setShowLogin(false);
      setPassword("");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Login failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <header className="border-b border-slate-800 bg-slate-950/90 backdrop-blur">
      <div className="mx-auto max-w-6xl px-4 h-14 flex items-center justify-between gap-4">
        <div className="flex items-center gap-6">
          <Link
            href="/"
            className="flex items-center gap-2 font-extrabold text-sm tracking-tight text-slate-100"
          >
            <ShieldCheck className="w-5 h-5 text-emerald-400" />
            <span>BD InfraAudit</span>
          </Link>
          <nav className="flex items-center gap-3 sm:gap-4 text-xs font-medium text-slate-400">
            <Link
              href="/reports"
              className="hover:text-slate-100 flex items-center gap-1"
            >
              <FileText className="w-3.5 h-3.5" />
              <span>Reports</span>
            </Link>
            <Link
              href="/capital-flight"
              className="hover:text-rose-300 text-rose-400/90 flex items-center gap-1"
            >
              <ShieldAlert className="w-3.5 h-3.5" />
              <span className="hidden xs:inline sm:inline">$234B Outflows</span>
              <span className="xs:hidden sm:hidden">$234B</span>
            </Link>
            <Link
              href="/admin"
              className="hover:text-slate-100 flex items-center gap-1"
            >
              <Settings className="w-3.5 h-3.5" />
              <span>Admin</span>
            </Link>
          </nav>
        </div>

        <div className="flex items-center gap-2">
          {user ? (
            <>
              <span className="hidden sm:inline text-xs text-slate-400">
                {user.email} ({user.role})
              </span>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => clearAuthSession()}
                className="h-8 text-xs gap-1.5"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sign out</span>
              </Button>
            </>
          ) : (
            <Button
              type="button"
              size="sm"
              onClick={() => setShowLogin((v) => !v)}
              className="h-8 text-xs gap-1.5"
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>Sign in</span>
            </Button>
          )}
        </div>
      </div>

      {showLogin && !user && (
        <div className="border-t border-slate-800 bg-slate-900/95 px-4 py-3">
          <form
            onSubmit={handleLogin}
            className="mx-auto max-w-6xl flex flex-wrap items-center gap-2"
          >
            <Input
              type="email"
              required
              placeholder="Email (e.g. admin@infraaudit.bd)"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-60 h-8 text-xs"
            />
            <Input
              type="password"
              required
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-48 h-8 text-xs"
            />
            <Button type="submit" size="sm" disabled={loading} className="h-8 text-xs">
              {loading ? "Signing in..." : "Login"}
            </Button>
            {error && <span className="text-xs text-rose-400">{error}</span>}
          </form>
        </div>
      )}
    </header>
  );
}

