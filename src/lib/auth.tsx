import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { api, sessionStore, type AuthSession } from "./api";

type AuthCtx = {
  session: AuthSession | null;
  isAdmin: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (data: { email: string; password: string; fullName: string }) => Promise<void>;
  logout: () => void;
};

const Ctx = createContext<AuthCtx | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<AuthSession | null>(null);

  useEffect(() => {
    setSession(sessionStore.get());
  }, []);

  const login = async (email: string, password: string) => {
    const s = await api<AuthSession>("/api/auth/login", {
      method: "POST",
      body: { email, password },
      auth: false,
    });
    sessionStore.set(s);
    setSession(s);
  };

  const register = async (data: { email: string; password: string; fullName: string }) => {
    const s = await api<AuthSession>("/api/auth/register", {
      method: "POST",
      body: data,
      auth: false,
    });
    sessionStore.set(s);
    setSession(s);
  };

  const logout = () => {
    sessionStore.clear();
    setSession(null);
  };

  const isAdmin = !!session?.roles?.some((r) => r.toLowerCase() === "admin");

  return <Ctx.Provider value={{ session, isAdmin, login, register, logout }}>{children}</Ctx.Provider>;
}

export function useAuth() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
