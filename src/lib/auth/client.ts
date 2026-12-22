import {
  inferAdditionalFields,
  jwtClient,
} from "better-auth/client/plugins";
import { createAuthClient } from "better-auth/react";

const AUTH_BASE_PATH = "/api/auth";
const AUTH_BASE_URL_FALLBACK = "https://auth-configuration.invalid/api/auth";

export class AuthConfigurationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "AuthConfigurationError";
  }
}

/**
 * Normalize NEXT_PUBLIC_API_URL to the backend's Better Auth base URL.
 *
 * The API base URL may be the backend origin, end with `/api`, or already be
 * the full `/api/auth` URL. Keeping a single normalized value prevents
 * Better Auth from receiving a partial path (it does not append `/api/auth`
 * when a path is already present) or producing a doubled path.
 */
export function normalizeAuthBaseUrl(apiBaseUrl: string | undefined): string {
  const trimmedUrl = apiBaseUrl?.trim();

  if (!trimmedUrl) {
    throw new AuthConfigurationError(
      "NEXT_PUBLIC_API_URL is not configured. Set it to the KrishiHaat API base URL before using authentication.",
    );
  }

  let parsedUrl: URL;

  try {
    parsedUrl = new URL(trimmedUrl);
  } catch {
    throw new AuthConfigurationError(
      "NEXT_PUBLIC_API_URL must be a valid absolute URL.",
    );
  }

  if (parsedUrl.protocol !== "http:" && parsedUrl.protocol !== "https:") {
    throw new AuthConfigurationError(
      "NEXT_PUBLIC_API_URL must use http or https.",
    );
  }

  if (parsedUrl.username || parsedUrl.password) {
    throw new AuthConfigurationError(
      "NEXT_PUBLIC_API_URL must not include embedded credentials.",
    );
  }

  const pathname = parsedUrl.pathname.replace(/\/+$/, "");

  if (pathname.endsWith(AUTH_BASE_PATH)) {
    return `${parsedUrl.origin}${pathname}`;
  }

  if (pathname.endsWith("/api")) {
    return `${parsedUrl.origin}${pathname}/auth`;
  }

  return `${parsedUrl.origin}${pathname}${AUTH_BASE_PATH}`;
}

function getInitialAuthBaseUrl(): string {
  const configuredApiUrl = process.env.NEXT_PUBLIC_API_URL?.trim();

  if (!configuredApiUrl) {
    return AUTH_BASE_URL_FALLBACK;
  }

  try {
    return normalizeAuthBaseUrl(configuredApiUrl);
  } catch {
    // Validate and surface configuration errors lazily when a request is made.
    return AUTH_BASE_URL_FALLBACK;
  }
}

const authBaseUrl = getInitialAuthBaseUrl();

export const authClient = createAuthClient({
  baseURL: authBaseUrl,
  // Better Auth's built-in cross-tab broadcast covers sign-out and
  // user/session updates, but not sign-in or sign-up. Use the documented
  // public revalidation option so other tabs safely reconcile against the
  // server when they regain visibility (or via useAuth().refetch()).
  sessionOptions: {
    refetchOnWindowFocus: true,
    refetchWhenOffline: false,
  },
  fetchOptions: {
    credentials: "include",
    onRequest() {
      normalizeAuthBaseUrl(process.env.NEXT_PUBLIC_API_URL);
    },
  },
  plugins: [
    inferAdditionalFields({
      user: {
        role: {
          type: "string",
          required: false,
          defaultValue: "user",
          input: true,
        },
        phone: {
          type: "string",
          required: false,
        },
        district: {
          type: "string",
          required: false,
        },
        address: {
          type: "string",
          required: false,
        },
        farmName: {
          type: "string",
          required: false,
        },
        isVerified: {
          type: "boolean",
          required: false,
          defaultValue: false,
          input: false,
        },
        applicationStatus: {
          type: "string",
          required: false,
          input: false,
        },
      },
    }),
    jwtClient(),
  ],
});
