const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000";

/**
 * Base fetch request for PharmaLens AI API
 */
async function apiFetch(endpoint: string, options: RequestInit = {}): Promise<any> {
  const url = `${API_BASE_URL}${endpoint}`;

  const headers = new Headers(options.headers || {});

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
