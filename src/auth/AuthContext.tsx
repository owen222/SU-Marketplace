// src/contexts/AuthContext.tsx
import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { Session, User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { signInUser, signUpUser, signOutUser, fetchUserRole } from "@/auth/AuthService";

export type AuthUser = User;

type AuthContextType = {
  user: AuthUser | null;
  role: string | null;
  session: Session | null;
  isLoading: boolean;
  signIn: typeof signInUser;
  signUp: typeof signUpUser;
  signOut: typeof signOutUser;
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [role, setRole] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

   const handleSignIn = async (params: { email: string; password: string }) => {
    const { user, session } = await signInUser(params); // call original service
    setUser(user);
    setSession(session);

    // fetch and save role
    const fetchedRole = await fetchUserRole(user.id);
    setRole(fetchedRole);

    return { user, session };
  };

  const handleSignUp = async (params: {
    email: string;
    password: string;
    fullName: string;
    role?: string;
  }) => {
    const newUser = await signUpUser(params);
    // If you want auto login role load after signup, you can also fetch role here.
    return newUser;
  };

  const handleSignOut = async () => {
    await signOutUser();
    setUser(null);
    setSession(null);
    setRole(null);
  };

  // Listen to Supabase auth state changes
  useEffect(() => {
    setIsLoading(true);
    // 1. Get initial session
    supabase.auth
      .getSession()
      .then(({ data: { session } }) => {
        setSession(session);
        setUser(session?.user ?? null);
      })
      .finally(() => setIsLoading(false));

    // 2. Listen for future changes (sign in, sign out, etc.)
    const { data: authListener } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        setSession(session);
        setUser(session?.user ?? null);

        if (session?.user) {
          fetchUserRole(session.user.id).then(setRole);
        } else {
          setRole(null);
}

        setIsLoading(false);
      },
    );

    // Cleanup listener on unmount
    return () => {
      authListener.subscription.unsubscribe();
    };
  }, []);

  const value = useMemo(
    () => ({
      session,
      role,
      user,
      isLoading,
      signIn: handleSignIn,
      signUp: handleSignUp,
      signOut: handleSignOut,
    }),
    [session, role, user, isLoading],
  );

  return (
    <AuthContext.Provider value={value}>
      {!isLoading && children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within <AuthProvider>");
  return ctx;
}