import axios from 'axios';
import { Config } from '../config';
import { getAuthToken } from '../utils/storage';
import { handleTokenExpiry, isTokenExpiredError } from '../services/authInterceptor';

const api = axios.create({
  baseURL: Config.API_BASE_URL,
  timeout: Config.API_TIMEOUT,
});

// Attach the saved login token to every request that does not already carry one
api.interceptors.request.use(async (config) => {
  if (!config.headers?.Authorization) {
    const token = await getAuthToken();
    if (token) config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Response interceptor to handle token expiry
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (isTokenExpiredError(error)) {
      await handleTokenExpiry();
    }
    return Promise.reject(error);
  }
);

export default api;
