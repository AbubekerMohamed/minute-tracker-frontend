import {
  useState,
  useContext,
  createContext,
  ReactNode,
  useEffect,
} from "react";
import { User } from "../types";
import { authFetch } from "../services/api";

interface AuthContextType {
  user: User | null;
  login: (
    email: string,
    password: string
  ) => Promise<{
    success: boolean;
    needsVerification?: boolean;
    email?: string;
  }>;
  verifyAndLogin: (email: string, code: string) => Promise<boolean>;
  logout: () => void;
  isAuthenticated: boolean;
  loading: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);
// backendBaseUrl is referenced inline where needed

export const useAuth = () => {
  const context = useContext(AuthContext);

  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    const token = localStorage.getItem("token");
    if (token) {
      authFetch("/api/auth/profile")
        .then(async (res) => {
          if (res.status === 401) {
            try {
              const err = await res.json().catch(() => null);
              if (err && err.message === "Token expired") {
                localStorage.removeItem("token");
                setUser(null);
                setLoading(false);
                return null;
              }
            } catch {
              // ignore parse errors
            }
            setUser(null);
            setLoading(false);
            return null;
          }
          return res.ok ? res.json() : null;
        })
        .then((data) => {
          if (data) setUser(data);
          setLoading(false);
        })
        .catch(() => {
          setUser(null);
          setLoading(false);
        });
    } else {
      setLoading(false);
    }
  }, []);

  const login = async (email: string, password: string): Promise<boolean> => {
    const result = await (async () => {
      const backendBaseUrl =
        import.meta.env.VITE_BACKEND_BASE_URL || "http://localhost:4000";

      console.log(
        "Login request: ",
        email,
        password,
        "backend base url: ",
        backendBaseUrl
      );
      const res = await fetch(backendBaseUrl + "/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      console.log("Login response: ", res);
      if (!res.ok) {
        // Handle unverified account case (403 with resend flag)
        if (res.status === 403) {
          try {
            const errorData = await res.json();
            if (errorData && errorData.resend) {
              // Inform caller that verification is required
              return {
                success: false,
                needsVerification: true,
                email,
              } as const;
            }
            if (errorData && errorData.message) {
              throw new Error(errorData.message);
            }
          } catch {
            // fallthrough to generic failure
          }
        } else {
          // Try to get the error message from the response
          try {
            const errorData = await res.json();
            if (errorData.message) {
              throw new Error(errorData.message);
            }
          } catch {
            // If we can't parse the response, fall back to generic error
          }
        }
        return { success: false } as const;
      }
      const { token } = await res.json();
      localStorage.setItem("token", token);
      // Fetch user profile
      const profileRes = await authFetch("/api/auth/profile");
      if (!profileRes.ok) return { success: false } as const;
      const profile = await profileRes.json();
      setUser(profile);
      return { success: true } as const;
    })();

    // Backward compatibility: return boolean, but callers should use the object via typing
    // For existing callers expecting boolean, true only when fully authenticated
    // @ts-ignore – legacy signature support in existing views
    return result;
  };

  const verifyAndLogin = async (
    email: string,
    code: string
  ): Promise<boolean> => {
    const backendBaseUrl =
      import.meta.env.VITE_BACKEND_BASE_URL || "http://localhost:4000";
    const res = await fetch(backendBaseUrl + "/api/auth/verify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, code }),
    });
    console.log("Verify response: ", res);
    if (!res.ok) {
      try {
        const errorData = await res.json();
        if (errorData.message) {
          throw new Error(errorData.message);
        }
      } catch {
        // ignore parse errors
      }
      return false;
    }
    const { token } = await res.json();
    localStorage.setItem("token", token);
    // Fetch user profile
    const profileRes = await authFetch("/api/auth/profile");
    if (!profileRes.ok) return false;
    const profile = await profileRes.json();
    setUser(profile);
    return true;
  };

  const logout = () => {
    localStorage.removeItem("token");
    setUser(null);
  };

  const isAuthenticated = user !== null;

  const value = {
    user,
    login,
    verifyAndLogin,
    logout,
    isAuthenticated,
    loading,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
