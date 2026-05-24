import axios from 'axios';

const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001/api',
  withCredentials: true, // sends HttpOnly refresh_token cookie automatically
});

// Attach access token from Zustand store (single source of truth)
api.interceptors.request.use((config) => {
  if (typeof window !== 'undefined') {
    try {
      const stored = localStorage.getItem('careermind-auth');
      if (stored) {
        const { state } = JSON.parse(stored) as { state: { token?: string } };
        if (state?.token) config.headers.Authorization = `Bearer ${state.token}`;
      }
    } catch {
      // ignore malformed storage
    }
  }
  return config;
});

// On 401: try refresh once via HttpOnly cookie, then redirect to login
api.interceptors.response.use(
  (res) => res,
  async (error) => {
    const original = error.config;

    // Only retry once; skip for auth endpoints to avoid loops
    const isAuthRoute = original?.url?.includes('/auth/');
    if (error.response?.status === 401 && !original._retry && !isAuthRoute) {
      original._retry = true;
      try {
        const { data } = await axios.post(
          `${process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001/api'}/auth/refresh`,
          {},
          { withCredentials: true },
        );
        // Update Zustand persisted store with new token
        try {
          const stored = localStorage.getItem('careermind-auth');
          if (stored) {
            const parsed = JSON.parse(stored) as { state: Record<string, unknown>; version: number };
            parsed.state.token = data.accessToken;
            localStorage.setItem('careermind-auth', JSON.stringify(parsed));
          }
        } catch { /* ignore */ }

        original.headers.Authorization = `Bearer ${data.accessToken}`;
        return api(original);
      } catch {
        // Refresh failed — clear auth state and redirect
        try { localStorage.removeItem('careermind-auth'); } catch { /* ignore */ }
        if (typeof window !== 'undefined') window.location.href = '/auth/login';
      }
    }
    return Promise.reject(error);
  },
);

export default api;
