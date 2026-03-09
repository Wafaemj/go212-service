import { useState, useEffect, createContext, useContext, ReactNode, useRef, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import type { User, Session } from "@supabase/supabase-js";

const AUTH_TIMEOUT = 5000;

interface AuthContextType {
  user: User | null;
  session: Session | null;
  isAdmin: boolean;
  isStaff: boolean;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<{ error: Error | null; isAdmin?: boolean; isStaff?: boolean }>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

async function resolveRoleStatus(userId: string, role: "admin" | "staff"): Promise<boolean> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), AUTH_TIMEOUT);

    const { data, error } = await supabase.rpc("has_role", {
      _user_id: userId,
      _role: role,
    });

    clearTimeout(timer);
    if (error) return false;
    return !!data;
  } catch {
    return false;
  }
}

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [isStaff, setIsStaff] = useState(false);
  const [loading, setLoading] = useState(true);
  const mountedRef = useRef(true);

  const checkRolesDeferred = useCallback((userId: string) => {
    setTimeout(() => {
      if (!mountedRef.current) return;
      Promise.all([
        resolveRoleStatus(userId, "admin"),
        resolveRoleStatus(userId, "staff"),
      ]).then(([admin, staff]) => {
        if (mountedRef.current) {
          setIsAdmin(admin);
          setIsStaff(staff);
        }
      });
    }, 0);
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    let initDone = false;

    // 1. Listener — NEVER await anything here, just sync state + defer admin check
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, newSession) => {
      if (!mountedRef.current) return;

      // Synchronous state updates only
      setSession(newSession);
      setUser(newSession?.user ?? null);

      if (!newSession?.user) {
        setIsAdmin(false);
        setIsStaff(false);
      } else {
        checkRolesDeferred(newSession.user.id);
      }

      // If init already ran, make sure loading is false
      if (initDone && mountedRef.current) {
        setLoading(false);
      }
    });

    // 2. Restore session — only runs once on mount
    supabase.auth.getSession().then(({ data: { session: restored } }) => {
      if (!mountedRef.current) return;
      initDone = true;

      setSession(restored);
      setUser(restored?.user ?? null);

      if (restored?.user) {
        Promise.all([
          resolveRoleStatus(restored.user.id, "admin"),
          resolveRoleStatus(restored.user.id, "staff"),
        ]).then(([admin, staff]) => {
          if (mountedRef.current) {
            setIsAdmin(admin);
            setIsStaff(staff);
            setLoading(false);
          }
        }).catch(() => {
          if (mountedRef.current) {
            setIsAdmin(false);
            setIsStaff(false);
            setLoading(false);
          }
        });
      } else {
        setIsAdmin(false);
        setIsStaff(false);
        setLoading(false);
      }
    }).catch(() => {
      if (mountedRef.current) {
        setIsAdmin(false);
        setIsStaff(false);
        setLoading(false);
      }
    });

    // Safety timeout — never hang more than 6s no matter what
    const safetyTimer = setTimeout(() => {
      if (mountedRef.current && loading) {
        setLoading(false);
      }
    }, 6000);

    return () => {
      mountedRef.current = false;
      clearTimeout(safetyTimer);
      subscription.unsubscribe();
    };
  }, []);

  const signIn = useCallback(async (email: string, password: string): Promise<{ error: Error | null; isAdmin?: boolean; isStaff?: boolean }> => {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) return { error: error as Error | null };

    let admin = false;
    let staff = false;
    if (data.user) {
      [admin, staff] = await Promise.all([
        resolveRoleStatus(data.user.id, "admin"),
        resolveRoleStatus(data.user.id, "staff"),
      ]);
      if (mountedRef.current) {
        setIsAdmin(admin);
        setIsStaff(staff);
      }
    }
    return { error: null, isAdmin: admin, isStaff: staff };
  }, []);

  const signOut = useCallback(async () => {
    await supabase.auth.signOut();
    if (mountedRef.current) {
      setIsAdmin(false);
      setIsStaff(false);
    }
  }, []);

  return (
    <AuthContext.Provider value={{ user, session, isAdmin, isStaff, loading, signIn, signOut }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
};
