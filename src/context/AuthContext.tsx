import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { supabase } from "../lib/supabase";
import {
  getCurrentSessionResult,
  signInWithCredentials,
  signOut as supabaseSignOut,
  type AuthRole,
  type AuthUser,
} from "../lib/auth";

type StoredSession = {
  user: AuthUser;
  role: AuthRole;
};

type LoginOutcome = {
  ok: boolean;
  message?: string;
};

type AuthContextValue = {
  user: AuthUser | null;
  role: AuthRole | null;
  loading: boolean;
  login: (username: string, password: string) => Promise<LoginOutcome>;
  logout: () => Promise<void>;
};

/* eslint-disable react-refresh/only-export-components -- provider and hook intentionally live in one context file */
const AuthContext = createContext<AuthContextValue | null>(null);

type AuthProviderProps = {
  children: ReactNode;
};

export function AuthProvider({ children }: AuthProviderProps) {
  const [session, setSession] = useState<StoredSession | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    async function restoreSession() {
      try {
        const result = await getCurrentSessionResult();
        if (!cancelled) {
          setSession(result);
        }
      } catch (error) {
        console.error("Error restoring auth session:", error);
        if (!cancelled) {
          setSession(null);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void restoreSession();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event) => {
      if (cancelled) return;

      if (event === "SIGNED_OUT") {
        setSession(null);
        setLoading(false);
        return;
      }

      if (event === "SIGNED_IN" || event === "TOKEN_REFRESHED") {
        void (async () => {
          try {
            const result = await getCurrentSessionResult();
            if (!cancelled) setSession(result);
          } catch (error) {
            console.error("Error refreshing auth session:", error);
            if (!cancelled) setSession(null);
          } finally {
            if (!cancelled) setLoading(false);
          }
        })();
      }
    });

    return () => {
      cancelled = true;
      subscription.unsubscribe();
    };
  }, []);

  const login = useCallback(
    async (username: string, password: string): Promise<LoginOutcome> => {
      try {
        const result = await signInWithCredentials(username, password);
        if (!result) {
          return {
            ok: false,
            message: "Usuario o contraseña incorrectos.",
          };
        }
        setSession(result);
        return { ok: true };
      } catch (error) {
        const detail =
          error instanceof Error ? error.message : "Error inesperado.";
        return { ok: false, message: `No se pudo iniciar sesión: ${detail}` };
      }
    },
    [],
  );

  const logout = useCallback(async () => {
    try {
      await supabaseSignOut();
    } catch (error) {
      console.error("Error signing out:", error);
    } finally {
      setSession(null);
    }
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user: session?.user ?? null,
      role: session?.role ?? null,
      loading,
      login,
      logout,
    }),
    [session, loading, login, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside an <AuthProvider>.");
  }
  return ctx;
}
