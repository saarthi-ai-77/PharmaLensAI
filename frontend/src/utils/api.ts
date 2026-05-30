const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000";

/**
 * Gets the JWT auth token from localStorage
 */
export function getAuthToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("pharmalens_token");
}

/**
 * Sets the JWT auth token in localStorage
 */
export function setAuthToken(token: string) {
  localStorage.setItem("pharmalens_token", token);
}

/**
 * Removes the JWT auth token from localStorage
 */
export function clearAuthToken() {
  localStorage.removeItem("pharmalens_token");
}

/**
 * Base fetch request with authorization header
 */
async function apiFetch(endpoint: string, options: RequestInit = {}): Promise<any> {
  const url = `${API_BASE_URL}${endpoint}`;
  const token = getAuthToken();

  const headers = new Headers(options.headers || {});
  if (token && !headers.has("Authorization")) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  const response = await fetch(url, {
    ...options,
    headers,
  });

  if (!response.ok) {
    let errorDetail = "An unexpected error occurred.";
    try {
      const data = await response.json();
      errorDetail = data.detail || errorDetail;
    } catch (_) {}
    
    // Auto logout if unauthorized
    if (response.status === 401 && endpoint !== "/api/auth/login") {
      clearAuthToken();
      if (typeof window !== "undefined") {
        window.location.href = "/login";
      }
    }

    throw new Error(errorDetail);
  }

  // Handle file download
  const contentType = response.headers.get("content-type");
  if (contentType && contentType.includes("application/pdf")) {
    return response.blob();
  }

  return response.json();
}

export const api = {
  // Authentication
  register: (name: string, email: string, password: string) =>
    apiFetch("/api/auth/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, email, password }),
    }),

  login: async (email: string, password: string) => {
    const res = await apiFetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    if (res.access_token) {
      setAuthToken(res.access_token);
    }
    return res;
  },

  me: () => apiFetch("/api/auth/me"),

  // CSV Uploads
  uploadCSV: (file: File) => {
    const formData = new FormData();
    formData.append("file", file);
    return apiFetch("/api/sales/upload", {
      method: "POST",
      body: formData, // fetch sets content-type multipart automatically when passing FormData
    });
  },

  getUploads: () => apiFetch("/api/sales/uploads"),

  // Dashboard Analytics
  getAnalytics: (filters: {
    upload_id?: string;
    product?: string;
    region?: string;
    start_date?: string;
    end_date?: string;
  }) => {
    const queryParams = new URLSearchParams();
    Object.entries(filters).forEach(([key, val]) => {
      if (val) queryParams.set(key, val);
    });
    return apiFetch(`/api/analytics?${queryParams.toString()}`);
  },

  // AI Insights
  getAIInsights: (upload_id?: string) => {
    const query = upload_id ? `?upload_id=${upload_id}` : "";
    return apiFetch(`/api/ai/insights${query}`);
  },

  chatAnalyst: (query: string, upload_id: string) =>
    apiFetch("/api/ai/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ query, upload_id }),
    }),

  downloadPDFReport: async (upload_id?: string) => {
    const query = upload_id ? `?upload_id=${upload_id}` : "";
    const blob = await apiFetch(`/api/report/pdf${query}`);
    
    // Trigger browser download
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `PharmaLens_Report_${upload_id ? upload_id.slice(0, 8) : "latest"}.pdf`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.URL.revokeObjectURL(url);
  },
};
