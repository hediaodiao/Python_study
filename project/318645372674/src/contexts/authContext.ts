import { createContext } from "react";

interface User {
  id: number;
  username: string;
  email: string | null;
  phone: string | null;
  role: string;
}

interface AuthContextType {
  isAuthenticated: boolean;
  user: User | null;
  token: string | null;
  setIsAuthenticated: (value: boolean) => void;
  setUser: (user: User | null) => void;
  setToken: (token: string | null) => void;
  login: (username: string, password: string) => Promise<boolean>;
  logout: () => void;
}

export const AuthContext = createContext<AuthContextType>({
  isAuthenticated: false,
  user: null,
  token: null,
  setIsAuthenticated: () => {},
  setUser: () => {},
  setToken: () => {},
  login: async () => false,
  logout: () => {},
});