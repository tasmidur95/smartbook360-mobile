"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { hasPermission, type Me, type TenantOption } from "@/core/auth/session";
import { useServices } from "./services-context";

type Status = "booting" | "anonymous" | "authenticated";

export interface LoginResult {
  tenants: TenantOption[] | null;
}

interface Session {
  status: Status;
  me: Me | null;
  /** Resolves with the business list when the account belongs to several and none was chosen yet. */
  login: (email: string, password: string, tenantId?: string) => Promise<LoginResult>;
  logout: () => Promise<void>;
  can: (permission: string) => boolean;
  /** Called by the http client when the session could not be renewed. */
  lost: () => void;
}

const SessionContext = createContext<Session | null>(null);

export function SessionProvider({ children, onLost }: { children: ReactNode; onLost: { current: () => void } }) {
  const { auth } = useServices();
  const [status, setStatus] = useState<Status>("booting");
  const [me, setMe] = useState<Me | null>(null);

  const enter = useCallback(async () => {
    setMe(await auth.me());
    setStatus("authenticated");
  }, [auth]);

  // On load the refresh cookie is exchanged for a token, so a reload keeps the user signed in.
  useEffect(() => {
    let alive = true;
    void (async () => {
      let session = await auth.refresh();
      // Opening the app on a weak connection must not look like being signed out: try a little longer first.
      for (let i = 0; alive && !session && auth.unreachable && i < 3; i++) {
        await new Promise((r) => setTimeout(r, 1500));
        session = await auth.refresh();
      }
      if (!alive) return;
      if (!session) return setStatus("anonymous");
      try {
        await enter();
      } catch {
        if (alive) setStatus("anonymous");
      }
    })();
    return () => {
      alive = false;
    };
  }, [auth, enter]);

  const login = useCallback(
    async (email: string, password: string, tenantId?: string): Promise<LoginResult> => {
      const result = await auth.login(email, password, tenantId);
      if (result.tenantSelectionRequired) return { tenants: result.tenants };
      await enter();
      return { tenants: null };
    },
    [auth, enter],
  );

  const logout = useCallback(async () => {
    await auth.logout();
    setMe(null);
    setStatus("anonymous");
  }, [auth]);

  const lost = useCallback(() => {
    auth.end();
    setMe(null);
    setStatus("anonymous");
  }, [auth]);

  useEffect(() => {
    onLost.current = lost;
  }, [onLost, lost]);

  const value = useMemo<Session>(() => ({ status, me, login, logout, lost, can: (p) => hasPermission(me, p) }), [status, me, login, logout, lost]);
  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession(): Session {
  const c = useContext(SessionContext);
  if (!c) throw new Error("SessionProvider is missing");
  return c;
}
