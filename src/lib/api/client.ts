import {
  AuthTokenError,
  getJwtCredential,
  invalidateJwtGeneration,
} from "@/lib/auth/token";
import type { ApiResponse } from "@/types";

export class ApiClientError extends Error {
  public readonly statusCode: number;
  public readonly data?: unknown;

  constructor(message: string, statusCode: number, data?: unknown) {
    super(message);
    this.name = "ApiClientError";
    this.statusCode = statusCode;
    this.data = data;
  }
}

export class ApiConfigurationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ApiConfigurationError";
  }
}

export interface RequestOptions extends Omit<RequestInit, "body"> {
  body?: unknown;
  params?: Record<string, string | number | boolean | undefined | null>;
  token?: string;
  /**
   * Retrieve a JWT from Better Auth and attach it as a Bearer token.
   * An explicit `token` takes precedence over this option.
   */
  authenticated?: boolean;
}

const getBaseUrl = (): string => {
  const baseUrl = process.env.NEXT_PUBLIC_API_URL?.trim();

  if (!baseUrl) {
    throw new ApiConfigurationError(
      "NEXT_PUBLIC_API_URL is not configured. Set it to the KrishiHaat API base URL before making requests.",
    );
  }

  return baseUrl.replace(/\/+$/, "");
};

const parseResponse = async <T>(response: Response): Promise<ApiResponse<T>> => {
  if (response.status === 204 || response.status === 205) {
    return { success: true };
  }

  const text = await response.text();

  if (!text) {
    if (!response.ok) {
      throw new ApiClientError(
        `Request failed with status ${response.status}`,
        response.status,
      );
    }

    return { success: true };
  }

  let data: ApiResponse<T>;

  try {
    data = JSON.parse(text) as ApiResponse<T>;
  } catch {
    if (!response.ok) {
      throw new ApiClientError(
        `Request failed with status ${response.status}${response.statusText ? ` (${response.statusText})` : ""}`,
        response.status,
        text,
      );
    }

    throw new ApiClientError(
      `Invalid JSON response from server (${response.status})`,
      response.status,
      text,
    );
  }

  if (!response.ok || data.success === false) {
    throw new ApiClientError(
      data.message || `Request failed with status ${response.status}`,
      response.status,
      data,
    );
  }

  return data;
};

/**
 * Native fetch API client wrapper.
 */
export async function apiRequest<T = unknown>(
  endpoint: string,
  options: RequestOptions = {},
): Promise<ApiResponse<T>> {
  const {
    body,
    params,
    headers,
    token,
    authenticated = false,
    method = "GET",
    ...customConfig
  } = options;

  const baseUrl = getBaseUrl();
  const normalizedEndpoint = endpoint.startsWith("/")
    ? endpoint
    : `/${endpoint}`;

  let url: URL;
  try {
    url = new URL(`${baseUrl}${normalizedEndpoint}`);
  } catch {
    throw new ApiConfigurationError(
      "NEXT_PUBLIC_API_URL must be a valid absolute URL.",
    );
  }

  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== "") {
        url.searchParams.append(key, String(value));
      }
    });
  }

  const baseHeaders = new Headers(headers);

  if (!baseHeaders.has("Accept")) {
    baseHeaders.set("Accept", "application/json");
  }

  if (body !== undefined && !baseHeaders.has("Content-Type")) {
    baseHeaders.set("Content-Type", "application/json");
  }

  const serializedBody = body !== undefined ? JSON.stringify(body) : undefined;
  const useAutomaticAuth = authenticated && !token;

  const createConfig = (authToken?: string): RequestInit => {
    const requestHeaders = new Headers(baseHeaders);

    if (authToken) {
      requestHeaders.set("Authorization", `Bearer ${authToken}`);
    }

    const config: RequestInit = {
      ...customConfig,
      method,
      headers: requestHeaders,
    };

    if (serializedBody !== undefined) {
      config.body = serializedBody;
    }

    return config;
  };

  try {
    let authToken = token;
    let authCredential: Awaited<ReturnType<typeof getJwtCredential>> | null =
      null;

    if (useAutomaticAuth) {
      authCredential = await getJwtCredential();
      authToken = authCredential.token;
    }

    let response = await fetch(url.toString(), createConfig(authToken));

    if (response.status === 401 && useAutomaticAuth && authCredential) {
      if (response.body) {
        await response.body.cancel().catch(() => undefined);
      }

      invalidateJwtGeneration(authCredential.generation);
      authCredential = await getJwtCredential();
      authToken = authCredential.token;
      response = await fetch(url.toString(), createConfig(authToken));
    }

    return await parseResponse<T>(response);
  } catch (error) {
    if (error instanceof ApiClientError) {
      throw error;
    }

    if (error instanceof AuthTokenError) {
      throw new ApiClientError(
        error.message,
        error.statusCode ?? 0,
        error,
      );
    }

    throw new ApiClientError(
      error instanceof Error
        ? error.message
        : "An unexpected network error occurred",
      0,
    );
  }
}

// Convenience helper methods
export const apiClient = {
  get: <T = unknown>(endpoint: string, options?: RequestOptions) =>
    apiRequest<T>(endpoint, { ...options, method: "GET" }),

  post: <T = unknown>(endpoint: string, body?: unknown, options?: RequestOptions) =>
    apiRequest<T>(endpoint, { ...options, method: "POST", body }),

  put: <T = unknown>(endpoint: string, body?: unknown, options?: RequestOptions) =>
    apiRequest<T>(endpoint, { ...options, method: "PUT", body }),

  patch: <T = unknown>(endpoint: string, body?: unknown, options?: RequestOptions) =>
    apiRequest<T>(endpoint, { ...options, method: "PATCH", body }),

  delete: <T = unknown>(endpoint: string, options?: RequestOptions) =>
    apiRequest<T>(endpoint, { ...options, method: "DELETE" }),
};
