import { createContext, useContext, useEffect, useMemo, useState } from "react";

export type AuthUser = {
  id: number;           // match your RPC return
  email: string;
  role: string;
  created_at?: string;
};

const LS_KEY = "user";

function getStoredUser(): AuthUser | null {
  try { return JSON.parse(localStorage.getItem(LS_KEY) || "null"); } catch { return null; }
}

function setStoredUser(u: AuthUser | null) {
  if (u) localStorage.setItem(LS_KEY, JSON.stringify(u));
  else localStorage.removeItem(LS_KEY);
}

type AuthContextType = {
  user: AuthUser | null;
  signIn: (u: AuthUser) => void;
  signOut: () => void;
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(() => getStoredUser());

  // keep state in sync with localStorage (in case other tabs change it)
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === LS_KEY) setUser(getStoredUser());
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const value = useMemo(
    () => ({
      user,
      signIn: (u: AuthUser) => { setStoredUser(u); setUser(u); },
      signOut: () => { setStoredUser(null); setUser(null); },
    }),
    [user]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within <AuthProvider>");
  return ctx;
}

