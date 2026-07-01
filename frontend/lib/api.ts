const BASE = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001/api';

function getToken() {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem('token');
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getToken();
  const res = await fetch(`${BASE}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message ?? 'Request failed');
  }
  return res.json();
}

export const api = {
  auth: {
    login: (email: string, password: string) =>
      request<{ access_token: string }>('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) }),
    register: (data: { name: string; email: string; password: string; monthlyIncome?: number }) =>
      request<{ access_token: string }>('/auth/register', { method: 'POST', body: JSON.stringify(data) }),
  },
  user: {
    me: () => request<any>('/users/me'),
    update: (data: any) => request<any>('/users/me', { method: 'PATCH', body: JSON.stringify(data) }),
  },
  transactions: {
    list: (month?: string) => request<any[]>(`/transactions${month ? `?month=${month}` : ''}`),
    summary: (month?: string) => request<any>(`/transactions/summary${month ? `?month=${month}` : ''}`),
    create: (data: any) => request<any>('/transactions', { method: 'POST', body: JSON.stringify(data) }),
    delete: (id: string) => request<any>(`/transactions/${id}`, { method: 'DELETE' }),
  },
  advisor: {
    advice: (month?: string) => request<any>(`/advisor/advice${month ? `?month=${month}` : ''}`),
    alerts: () => request<any[]>('/advisor/alerts'),
    chat: (message: string) => request<{ reply: string }>('/advisor/chat', { method: 'POST', body: JSON.stringify({ message }) }),
    clearHistory: () => request<any>('/advisor/chat/history', { method: 'DELETE' }),
  },
};
