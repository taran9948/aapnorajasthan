import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { API_BASE_URL } from "@/lib/api";

type Role = "admin" | "editor" | "developer" | "Admin" | "Editor" | "Developer";

interface User { 
  name: string; 
  role: Role; 
  email?: string; 
  profilePic?: string; // Photo ke liye
}

interface AuthCtx {
  user: User | null;
  isCheckingSession: boolean;
  login: (name: string, role: Role, email?: string, profilePic?: string) => void;
  logout: () => void;
  updateUser: (data: Partial<User>) => void; 
  setRole: (role: Role) => void; // 👉 Yahan setRole ka type add kiya
}

const Ctx = createContext<AuthCtx | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isCheckingSession, setIsCheckingSession] = useState(true);

  const clearLocalSession = () => {
    setUser(null);
    localStorage.removeItem("ar_admin_user");
    localStorage.removeItem("userRole");
    localStorage.removeItem("userName");
  };

  useEffect(() => {
    let active = true;
    const restoreSession = async () => {
      try {
        const response = await fetch(`${API_BASE_URL}/api/auth/session`, { credentials: "include" });
        if (!response.ok) throw new Error("No active session");
        const { user: sessionUser } = await response.json();
        if (!active) return;
        const safeUser: User = { name: sessionUser.name, role: sessionUser.role, email: sessionUser.email, profilePic: sessionUser.profilePic };
        setUser(safeUser);
        localStorage.setItem("ar_admin_user", JSON.stringify(safeUser));
      } catch {
        if (active) clearLocalSession();
      } finally {
        if (active) setIsCheckingSession(false);
      }
    };
    const handleExpired = () => clearLocalSession();
    window.addEventListener("aapno:session-expired", handleExpired);
    void restoreSession();
    return () => { active = false; window.removeEventListener("aapno:session-expired", handleExpired); };
  }, []);

  const login = (name: string, role: Role, email?: string, profilePic?: string) => {
    const u: User = { name, role, email, profilePic };
    setUser(u);
    localStorage.setItem("ar_admin_user", JSON.stringify(u));
  };

  const logout = () => { 
    void fetch(`${API_BASE_URL}/api/auth/logout`, { method: "POST", credentials: "include" });
    clearLocalSession();
  };

  const updateUser = (data: Partial<User>) => {
    if (user) {
      const updatedUser = { ...user, ...data };
      setUser(updatedUser);
      localStorage.setItem("ar_admin_user", JSON.stringify(updatedUser));
    }
  };

  // 👉 Naya function banaya jo Users.tsx me setRole wale error ko theek karega
  const setRole = (role: Role) => {
    updateUser({ role });
  };

  // 👉 setRole ko Provider ki value me pass kar diya
  return <Ctx.Provider value={{ user, isCheckingSession, login, logout, updateUser, setRole }}>{children}</Ctx.Provider>;
}

export const useAuth = () => {
  const c = useContext(Ctx);
  if (!c) throw new Error("useAuth must be used within AuthProvider");
  return c;
};
