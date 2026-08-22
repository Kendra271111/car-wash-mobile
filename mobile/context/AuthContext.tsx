import React, { createContext, useContext, useEffect, useState } from "react";
import authController, { User } from "../controllers/authController";

type AuthContextType = {
  user: User | null;
  loading: boolean;
  setUser: (user: User | null) => void;
  logout: () => Promise<void>;
};

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null); //useState untuk menyimpan data yang boleh berubah, kalau ini harus User/null.. dan nilai awal null
  const [loading, setLoading] = useState(true); 

  useEffect(() => {
    const loadUser = async () => {
      try {
        const storedUser = await authController.getUser();
        setUser(storedUser);
      } catch (e) {
        setUser(null);
      } finally {
        setLoading(false);
      }
    };

    loadUser();
  }, []);

  const logout = async () => {
    await authController.logout();
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, setUser, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}