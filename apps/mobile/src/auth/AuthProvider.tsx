import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  authenticatedRequest,
  clearRefreshToken,
  clearSelectedBusinessId,
  publicRequest,
  readRefreshToken,
  readSelectedBusinessId,
  refreshNativeSession,
  saveRefreshToken,
  saveSelectedBusinessId,
  type TokenResponse,
} from "@/src/api/client";
import type { Business, User } from "@/src/auth/types";

type AuthContextValue = {
  loading: boolean;
  accessToken: string | null;
  user: User | null;
  businesses: Business[];
  activeBusiness: Business | null;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  setActiveBusiness: (business: Business) => void;
  createBusiness: (payload: {
    name: string;
    business_type: string;
    workflow_mode: "bookings" | "tracking" | "both";
    whatsapp_priority: "essential" | "important" | "not_now";
  }) => Promise<Business>;
  request: <T>(path: string, init?: RequestInit) => Promise<T>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

async function fetchAccount(token: string): Promise<{ user: User; businesses: Business[] }> {
  const [user, businesses] = await Promise.all([
    authenticatedRequest<User>("/auth/me", token),
    authenticatedRequest<Business[]>("/businesses", token),
  ]);
  return { user, businesses };
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [loading, setLoading] = useState(true);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [businesses, setBusinesses] = useState<Business[]>([]);
  const [activeBusiness, setActiveBusiness] = useState<Business | null>(null);
  const refreshInFlight = useRef<Promise<string | null> | null>(null);

  const restoreBusiness = useCallback(async (available: Business[]) => {
    try {
      const savedId = await readSelectedBusinessId();
      return available.find((item) => item.id === savedId)
        ?? (available.length === 1 ? available[0] : null);
    } catch {
      return available.length === 1 ? available[0] : null;
    }
  }, []);

  const acceptSession = useCallback(async (tokens: TokenResponse) => {
    // Persist the rotated refresh token before exposing the new access token.
    await saveRefreshToken(tokens.refresh_token);
    setAccessToken(tokens.access_token);
    const account = await fetchAccount(tokens.access_token);
    setUser(account.user);
    setBusinesses(account.businesses);
    setActiveBusiness(await restoreBusiness(account.businesses));
  }, [restoreBusiness]);

  const clearSession = useCallback(async () => {
    await Promise.all([
      clearRefreshToken().catch(() => undefined),
      clearSelectedBusinessId().catch(() => undefined),
    ]);
    setAccessToken(null);
    setUser(null);
    setBusinesses([]);
    setActiveBusiness(null);
  }, []);

  const refreshSession = useCallback((): Promise<string | null> => {
    if (refreshInFlight.current) return refreshInFlight.current;
    const operation = (async (): Promise<string | null> => {
      const refreshToken = await readRefreshToken();
      if (!refreshToken) return null;
      try {
        const tokens = await refreshNativeSession(refreshToken);
        await saveRefreshToken(tokens.refresh_token);
        setAccessToken(tokens.access_token);
        return tokens.access_token;
      } catch (error) {
        if ((error as { status?: number }).status === 401) {
          await clearSession();
          return null;
        }
        throw error;
      }
    })();
    refreshInFlight.current = operation;
    return operation.finally(() => {
      refreshInFlight.current = null;
    });
  }, [clearSession]);

  useEffect(() => {
    let mounted = true;
    async function restore() {
      try {
        const refreshToken = await readRefreshToken();
        if (!refreshToken) return;
        let tokens: TokenResponse;
        try {
          tokens = await refreshNativeSession(refreshToken);
          await saveRefreshToken(tokens.refresh_token);
        } catch (error) {
          if ((error as { status?: number }).status === 401) {
            await clearRefreshToken().catch(() => undefined);
          }
          return;
        }
        if (!mounted) return;
        setAccessToken(tokens.access_token);
        try {
          const account = await fetchAccount(tokens.access_token);
          if (!mounted) return;
          setUser(account.user);
          setBusinesses(account.businesses);
          setActiveBusiness(await restoreBusiness(account.businesses));
        } catch {
          // Keep the rotated refresh token if profile loading fails during an API outage.
        }
      } catch {
        // A temporary secure-storage or network failure must not crash app startup.
      } finally {
        if (mounted) setLoading(false);
      }
    }
    void restore();
    return () => {
      mounted = false;
    };
  }, [restoreBusiness]);

  const signIn = useCallback(async (email: string, password: string) => {
    const tokens = await publicRequest<TokenResponse>("/auth/mobile/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    });
    await acceptSession(tokens);
  }, [acceptSession]);

  const signOut = useCallback(async () => {
    const refreshToken = await readRefreshToken();
    if (refreshToken) {
      await publicRequest<void>("/auth/mobile/logout", {
        method: "POST",
        body: JSON.stringify({ refresh_token: refreshToken }),
      }).catch(() => undefined);
    }
    await clearSession();
  }, [clearSession]);

  const setBusiness = useCallback((business: Business) => {
    const permitted = businesses.find((item) => item.id === business.id);
    if (permitted) {
      setActiveBusiness(permitted);
      void saveSelectedBusinessId(permitted.id).catch(() => undefined);
    }
  }, [businesses]);

  const request = useCallback(async <T,>(path: string, init: RequestInit = {}): Promise<T> => {
    if (!accessToken) throw new Error("Please sign in to continue.");
    try {
      return await authenticatedRequest<T>(path, accessToken, init);
    } catch (error) {
      if ((error as { status?: number }).status !== 401) throw error;
      const nextAccessToken = await refreshSession();
      if (!nextAccessToken) throw new Error("Your session has expired. Please sign in again.");
      return authenticatedRequest<T>(path, nextAccessToken, init);
    }
  }, [accessToken, refreshSession]);

  const createBusiness = useCallback(async (payload: {
    name: string;
    business_type: string;
    workflow_mode: "bookings" | "tracking" | "both";
    whatsapp_priority: "essential" | "important" | "not_now";
  }) => {
    const created = await request<Business>("/businesses", {
      method: "POST",
      body: JSON.stringify(payload),
    });
    setBusinesses((current) => [...current, created]);
    setActiveBusiness(created);
    await saveSelectedBusinessId(created.id).catch(() => undefined);
    return created;
  }, [request]);

  const value = useMemo<AuthContextValue>(() => ({
    loading,
    accessToken,
    user,
    businesses,
    activeBusiness,
    signIn,
    signOut,
    setActiveBusiness: setBusiness,
    createBusiness,
    request,
  }), [
    loading, accessToken, user, businesses, activeBusiness,
    signIn, signOut, setBusiness, createBusiness, request,
  ]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error("useAuth must be used within AuthProvider");
  return value;
}
