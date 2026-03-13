import React, { createContext, useContext, useState, useEffect, useCallback } from "react";
import { toast } from "sonner";

interface AuthUser {
  email: string;
}

interface AuthContextType {
  user: AuthUser | null;
  accessToken: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  isSessionExpired: boolean;
  login: (accessToken: string, refreshToken: string, email: string) => void;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSessionExpired, setIsSessionExpired] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem("access_token");
    const email = localStorage.getItem("user_email");
    if (token && email) {
      setAccessToken(token);
      setUser({ email });
    }
    setIsLoading(false);
  }, []);

  const login = useCallback((access: string, refresh: string, email: string) => {
    localStorage.setItem("access_token", access);
    localStorage.setItem("refresh_token", refresh);
    localStorage.setItem("user_email", email);
    setAccessToken(access);
    setUser({ email });
    setIsSessionExpired(false);
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem("access_token");
    localStorage.removeItem("refresh_token");
    localStorage.removeItem("user_email");
    setAccessToken(null);
    setUser(null);
    setIsSessionExpired(false);
  }, []);

  useEffect(() => {
    const handleUnauthorized = () => {
      // Instead of immediate logout, we set the expired state
      // This allows pages to render the "Session Expired" UI
      setIsSessionExpired(true);
      toast.error("Session expired. Please log in again.");
    };

    window.addEventListener("auth:unauthorized", handleUnauthorized);
    return () => {
      window.removeEventListener("auth:unauthorized", handleUnauthorized);
    };
  }, []);

  const authValue = React.useMemo(() => ({
    user,
    accessToken,
    isAuthenticated: !!accessToken,
    isLoading,
    isSessionExpired,
    login,
    logout
  }), [user, accessToken, isLoading, isSessionExpired, login, logout]);

  return (
    <AuthContext.Provider value={authValue}>
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
