import { createContext, useContext, useState, ReactNode } from "react";

import { api } from "@/lib/api";

interface User {
    id: string;
    username: string;
    role: "admin" | "user";
}

interface AuthContextType {
    user: User | null;
    login: (username: string, password: string) => Promise<boolean>;
    logout: () => void;
    isAuthenticated: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
    const context = useContext(AuthContext);
    if (!context) {
        throw new Error("useAuth must be used within an AuthProvider");
    }
    return context;
};

interface AuthProviderProps {
    children: ReactNode;
}

export const AuthProvider = ({ children }: AuthProviderProps) => {
    const [user, setUser] = useState<User | null>(() => {
        // Check if user is already logged in (from localStorage)
        const savedUser = localStorage.getItem("user");
        const token = localStorage.getItem("token");
        return (savedUser && token) ? JSON.parse(savedUser) : null;
    });

    const login = async (username: string, password: string): Promise<boolean> => {
        try {
            const data = await api.post("/auth/login", { username, password });

            if (data.success) {
                const newUser: User = {
                    id: data.user.id.toString(),
                    username: data.user.username || data.user.name,
                    role: data.user.role,
                };
                setUser(newUser);
                localStorage.setItem("user", JSON.stringify(newUser));
                localStorage.setItem("token", data.token);
                return true;
            }
            return false;
        } catch (error) {
            console.error("Login Error:", error);
            return false;
        }
    };

    const logout = () => {
        setUser(null);
        localStorage.removeItem("user");
        localStorage.removeItem("token");
    };

    const value = {
        user,
        login,
        logout,
        isAuthenticated: !!user,
    };

    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
