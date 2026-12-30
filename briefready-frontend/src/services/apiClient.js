import { APP_CONFIG } from '../constants/config';

export class ApiError extends Error {
  constructor(message, status = 0, details = null) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.details = details;
  }
}

/**
 * Centralized HTTP client for the BriefReady Express API.
 * Components never call fetch() directly—everything goes through service modules.
 */
export async function apiRequest(endpoint, options = {}) {
  const { method = 'GET', body, headers = {}, timeoutMs = 15000 } = options;
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  const isFormData = body instanceof FormData;
  const finalHeaders = {
    ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
    ...headers,
  };

  try {
    const response = await fetch(`${APP_CONFIG.apiBaseUrl}${endpoint}`, {
      method,
      headers: finalHeaders,
      body: isFormData ? body : body ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });

    if (!response.ok) {
      let errorPayload = null;
      try {
        errorPayload = await response.json();
      } catch {
        // Non-JSON error response
      }
      throw new ApiError(
        errorPayload?.detail || errorPayload?.message || `Request failed (${response.status})`,
        response.status,
        errorPayload
      );
    }

    const contentType = response.headers.get('content-type') || '';
    if (contentType.includes('application/json')) {
      return await response.json();
    }
    if (contentType.includes('application/pdf')) {
      return await response.blob();
    }
    return await response.text();
  } catch (err) {
    if (err.name === 'AbortError') {
      throw new ApiError('Request timed out. Please verify the backend server is running.', 408);
    }
    if (err instanceof ApiError) throw err;
    throw new ApiError(
      'Unable to reach the BriefReady server. Please wait a moment and try again.',
      0,
      err
    );
  } finally {
    clearTimeout(timeoutId);
  }
}

