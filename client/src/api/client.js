/**
 * Thin wrapper around fetch. Every call goes through request(), which
 *   - prefixes the API base URL,
 *   - attaches the token when there is one,
 *   - turns a non-2xx response into a thrown ApiError carrying the server's
 *     own message, so the UI can show exactly what the API said.
 */
const BASE_URL = import.meta.env.VITE_API_URL || '';
const TOKEN_KEY = 'sweety.token';

export class ApiError extends Error {
  constructor(message, status, details) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.details = details;
  }
}

export function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token) {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
}

async function request(path, { method = 'GET', body, auth = true } = {}) {
  const token = auth ? getToken() : null;

  const response = await fetch(`${BASE_URL}${path}`, {
    method,
    headers: {
      ...(body ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });

  if (response.status === 204) return null;

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    throw new ApiError(
      data?.error?.message || `Request failed (${response.status})`,
      response.status,
      data?.error?.details,
    );
  }

  return data;
}

function withDate(path, date) {
  return date ? `${path}?date=${encodeURIComponent(date)}` : path;
}

export const api = {
  // auth
  signup: (payload) => request('/api/auth/signup', { method: 'POST', body: payload, auth: false }),
  login: (payload) => request('/api/auth/login', { method: 'POST', body: payload, auth: false }),

  // readings
  listReadings: ({ from, to } = {}) => {
    const params = new URLSearchParams();
    if (from) params.set('from', from);
    if (to) params.set('to', to);
    const query = params.toString();
    return request(`/api/readings${query ? `?${query}` : ''}`);
  },
  createReading: (payload) => request('/api/readings', { method: 'POST', body: payload }),
  updateReading: (id, payload) => request(`/api/readings/${id}`, { method: 'PUT', body: payload }),
  deleteReading: (id) => request(`/api/readings/${id}`, { method: 'DELETE' }),

  // reports
  dailyReport: (date) => request(withDate('/api/reports/daily', date)),
  monthToDateReport: (date) => request(withDate('/api/reports/month-to-date', date)),
  monthlyReport: (date) => request(withDate('/api/reports/monthly', date)),
};
