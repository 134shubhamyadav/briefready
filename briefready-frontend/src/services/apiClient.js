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
  const {
    method = 'GET',
    body,
    headers = {},
    timeoutMs = 15000,
    retryOnNetworkError = false,
  } = options;

  const isFormData = body instanceof FormData;
  const finalHeaders = {
    ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
    ...headers,
  };

  const maxAttempts = retryOnNetworkError ? 2 : 1;

  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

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

      const contentType = (response.headers.get('content-type') || '').toLowerCase();
      const wantsBlob =
        options.responseType === 'blob' ||
        contentType.includes('application/pdf') ||
        contentType.includes('officedocument') ||
        contentType.includes('application/zip') ||
        contentType.includes('application/octet-stream');

      if (contentType.includes('application/json')) {
        try {
          return await response.json();
        } catch (parseErr) {
          throw new ApiError(
            'Received an unreadable response from the BriefReady server. Please try again.',
            response.status,
            parseErr
          );
        }
      }
      if (wantsBlob) {
        return await response.blob();
      }
      return await response.text();
    } catch (err) {
      if (err.name === 'AbortError') {
        throw new ApiError(
          'Request timed out while waiting for a response. Please try again—large files or image OCR can take a little longer.',
          408
        );
      }
      if (err instanceof ApiError) throw err;

      if (attempt < maxAttempts) {
        await new Promise((resolve) => setTimeout(resolve, 450));
        continue;
      }

      throw new ApiError(
        'Unable to reach the BriefReady server. Please wait a moment and try again.',
        0,
        err
      );
    } finally {
      clearTimeout(timeoutId);
    }
  }
}

