const API_URL = "http://localhost:5000/api";

type RequestMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

interface RequestOptions {
    method?: RequestMethod;
    body?: any;
    headers?: Record<string, string>;
}

const apiFunc = async <T = any>(endpoint: string, options: RequestOptions = {}): Promise<T> => {
    const { method = "GET", body, headers = {} } = options;
    const token = localStorage.getItem("token");

    const fetchOptions: RequestInit = {
        method,
        headers: {
            "Content-Type": "application/json",
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
            ...headers,
        },
    };

    if (body) {
        fetchOptions.body = JSON.stringify(body);
    }

    try {
        const response = await fetch(`${API_URL}${endpoint}`, fetchOptions);

        if (response.status === 401) {
            console.error("401 Unauthorized - Logging out");
            localStorage.removeItem("token");
            localStorage.removeItem("user");
            window.location.href = "/login";
            throw new Error("Unauthorized");
        }

        const data = await response.json();
        return data as T;
    } catch (error) {
        console.error(`API Call Error (${endpoint}):`, error);
        throw error;
    }
};

export const api = Object.assign(apiFunc, {
    get: <T = any>(endpoint: string, headers?: Record<string, string>) =>
        apiFunc<T>(endpoint, { method: "GET", headers }),

    post: <T = any>(endpoint: string, body: any, headers?: Record<string, string>) =>
        apiFunc<T>(endpoint, { method: "POST", body, headers }),

    put: <T = any>(endpoint: string, body: any, headers?: Record<string, string>) =>
        apiFunc<T>(endpoint, { method: "PUT", body, headers }),

    patch: <T = any>(endpoint: string, body: any, headers?: Record<string, string>) =>
        apiFunc<T>(endpoint, { method: "PATCH", body, headers }),

    delete: <T = any>(endpoint: string, headers?: Record<string, string>) =>
        apiFunc<T>(endpoint, { method: "DELETE", headers }),
});
