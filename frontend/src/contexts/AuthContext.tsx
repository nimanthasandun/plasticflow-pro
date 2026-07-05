import { createContext, useContext, useState, useEffect, ReactNode } from "react";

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
    const [user, setUser] = useState<User | null>(null);
    const [isValidating, setIsValidating] = useState(true);

    // On mount, validate the stored token with the server
    useEffect(() => {
        const validateToken = async () => {
            const savedUser = localStorage.getItem("user");
            const token = localStorage.getItem("token");

            if (!savedUser || !token) {
                setIsValidating(false);
                return;
            }

            try {
                const data = await api.get("/auth/me");
                if (data.success) {
                    setUser(JSON.parse(savedUser));
                } else {
                    // Token invalid — clear and force re-login
                    localStorage.removeItem("user");
                    localStorage.removeItem("token");
                }
            } catch {
                // Network error or 401 — clear stale token
                localStorage.removeItem("user");
                localStorage.removeItem("token");
            } finally {
                setIsValidating(false);
            }
        };

        validateToken();
    }, []);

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

    if (isValidating) {
        return (
            <div className="flex items-center justify-center h-screen bg-background">
                <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
            </div>
        );
    }

    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
