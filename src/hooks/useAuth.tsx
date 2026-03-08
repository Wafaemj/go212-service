import { useState, useEffect, createContext, useContext, ReactNode, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import type { User, Session } from "@supabase/supabase-js";

const AUTH_TIMEOUT = 5000;

interface AuthContextType {
  user: User | null;
  session: Session | null;
  isAdmin: boolean;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<{ error: Error | null }>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

function withTimeout<T>(promise: Promise<T>, ms: number, fallback: T): Promise<T> {
  return Promise.race([
    promise,
    new Promise<T>((resolve) => setTimeout(() => resolve(fallback), ms)),
  ]);
}

async function resolveAdminStatus(userId: string): Promise<boolean> {
  try {
    const rpcPromise = new Promise<{ data: boolean | null; error: any }>((resolve) => {
      supabase.rpc("has_role", { _user_id: userId, _role: "admin" }).then(res => resolve(res));
    });
    const result = await withTimeout(
      rpcPromise,
      AUTH_TIMEOUT,
      { data: false as boolean | null, error: null }
    );
    if (result.error) return false;
    return !!result.data;
  } catch {
    return false;
  }
}

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;

    // 1. Set up listener FIRST (but don't await inside it)
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, newSession) => {
      if (!mountedRef.current) return;
      setSession(newSession);
      setUser(newSession?.user ?? null);

      if (newSession?.user) {
        // Fire-and-forget admin check (non-blocking)
        resolveAdminStatus(newSession.user.id).then((admin) => {
          if (mountedRef.current) setIsAdmin(admin);
        });
      } else {
        setIsAdmin(false);
      }
    });

    // 2. Then restore session deterministically
    const init = async () => {
      try {
        const { data: { session: restored } } = await withTimeout(
          supabase.auth.getSession(),
          AUTH_TIMEOUT,
          { data: { session: null }, error: null }
        );
        if (!mountedRef.current) return;

        setSession(restored);
        setUser(restored?.user ?? null);

        if (restored?.user) {
          const admin = await resolveAdminStatus(restored.user.id);
          if (mountedRef.current) setIsAdmin(admin);
        } else {
          if (mountedRef.current) setIsAdmin(false);
        }
      } catch {
        if (mountedRef.current) setIsAdmin(false);
      } finally {
        if (mountedRef.current) setLoading(false);
      }
    };

    init();

    return () => {
      mountedRef.current = false;
      subscription.unsubscribe();
    };
  }, []);

  const signIn = async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    return { error: error as Error | null };
  };

  const signOut = async () => {
    await supabase.auth.signOut();
    if (mountedRef.current) {
      setIsAdmin(false);
    }
  };

  return (
    <AuthContext.Provider value={{ user, session, isAdmin, loading, signIn, signOut }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
};
