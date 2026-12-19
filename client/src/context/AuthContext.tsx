import { createContext, useContext, useState, type ReactNode } from "react";

type User = {
  id: number;
  email: string;
};

type AuthContextType = {
  token: string | null;
  user: User | null;

  login: (token: string, user: User) => void;

  logout: () => void;
};

const AuthContext = createContext<AuthContextType | null>(null);

type Props = {
  children: ReactNode;
};

export function AuthProvider({ children }: Props) {
  const [token, setToken] = useState<string | null>(
    localStorage.getItem("token"),
  );

  const storedUser = localStorage.getItem("user");

  const [user, setUser] = useState<User | null>(
    storedUser && storedUser !== "undefined" ? JSON.parse(storedUser) : null,
  );

  function login(token: string, user: User) {
    localStorage.setItem("token", token);

    localStorage.setItem("user", JSON.stringify(user));

    setToken(token);

    setUser(user);
  }

  function logout() {
    localStorage.removeItem("token");

    localStorage.removeItem("user");

    setToken(null);

    setUser(null);
  }

  return (
    <AuthContext.Provider
      value={{
        token,
        user,
        login,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used inside AuthProvider");
  }

  return context;
}
