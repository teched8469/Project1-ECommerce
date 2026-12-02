import axios from 'axios';

// One Axios instance for the whole app. `withCredentials` lets the browser send the login cookie.
const api = axios.create({ baseURL: import.meta.env.VITE_API_URL || '/api', withCredentials: true });

// ---- CSRF token handling: fetched once, then attached to every POST/PUT/PATCH/DELETE ----
let csrfToken = null;
let pending = null;
export function ensureCsrf(force = false) {
  if (csrfToken && !force) return Promise.resolve(csrfToken);
  if (!pending) {
    pending = axios.get(`${api.defaults.baseURL}/auth/csrf`, { withCredentials: true })
      .then((r) => (csrfToken = r.data.csrfToken))
      .finally(() => { pending = null; });
  }
  return pending;
}

api.interceptors.request.use(async (config) => {
  if (!['get', 'head', 'options'].includes((config.method || 'get').toLowerCase())) {
    config.headers['X-CSRF-Token'] = await ensureCsrf();
  }
  return config;
});

api.interceptors.response.use(
  (r) => r,
  async (error) => {
    const cfg = error.config;
    if (error.response?.data?.code === 'CSRF_INVALID' && cfg && !cfg._retried) {
      cfg._retried = true;
      await ensureCsrf(true);
      return api(cfg);
    }
    return Promise.reject(error);
  }
);

export const errMsg = (e) => e?.response?.data?.message || 'Something went wrong. Please check your connection and try again.';
export const fieldErrors = (e) => e?.response?.data?.errors || {};

export default api;
