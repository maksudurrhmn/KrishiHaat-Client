import { AuthConfigurationError, authClient } from "./client";

export class AuthTokenError extends Error {
  public readonly statusCode?: number;

  constructor(message: string, statusCode?: number, options?: ErrorOptions) {
    super(message, options);
    this.name = "AuthTokenError";
    this.statusCode = statusCode;
  }
}

interface TokenResponse {
  token: string;
}

export interface JwtCredential {
  token: string;
  generation: number;
}

let cachedJwt: JwtCredential | null = null;
let tokenRequest: {
  generation: number;
  promise: Promise<JwtCredential>;
} | null = null;
let tokenGeneration = 0;

async function requestJwt(): Promise<string> {
  try {
    const response = await authClient.$fetch<TokenResponse>("/token", {
      method: "GET",
      credentials: "include",
      cache: "no-store",
    });

    if (response.error || !response.data) {
      throw new AuthTokenError(
        response.error?.message ||
          "Failed to retrieve the authentication token.",
        response.error?.status,
      );
    }

    const token = response.data.token;

    if (typeof token !== "string" || token.length === 0) {
      throw new AuthTokenError(
        "The authentication token endpoint returned an invalid response.",
      );
    }

    return token;
  } catch (error) {
    if (
      error instanceof AuthTokenError ||
      error instanceof AuthConfigurationError
    ) {
      throw error;
    }

    const message =
      error instanceof Error && error.name === "AbortError"
        ? "The authentication token request was aborted."
        : "Failed to retrieve the authentication token.";

    throw new AuthTokenError(message, undefined, { cause: error });
  }
}

function startTokenRequest(): Promise<JwtCredential> {
  const generation = ++tokenGeneration;

  const trackedRequest = requestJwt()
    .then((token) => {
      const credential: JwtCredential = { token, generation };

      if (tokenGeneration === generation) {
        cachedJwt = credential;
      }

      return credential;
    })
    .finally(() => {
      if (tokenRequest?.generation === generation) {
        tokenRequest = null;
      }
    });

  tokenRequest = { generation, promise: trackedRequest };
  return trackedRequest;
}

/**
 * Retrieve the cached JWT credential together with its generation.
 *
 * Concurrent callers share one in-flight `/token` request and receive the
 * same generation, which lets request retries distinguish a stale credential
 * from a newer credential even when the JWT string itself is unchanged.
 */
export async function getJwtCredential(): Promise<JwtCredential> {
  if (cachedJwt) {
    return cachedJwt;
  }

  if (tokenRequest) {
    return tokenRequest.promise;
  }

  return startTokenRequest();
}

/**
 * Retrieve the backend JWT using the Better Auth session cookie.
 *
 * The token is cached in memory only. Concurrent callers share the same
 * in-flight request so only one `/token` request is made at a time.
 */
export async function getJwt(): Promise<string> {
  const credential = await getJwtCredential();
  return credential.token;
}

/**
 * Invalidate a cached/in-flight JWT only when `generation` is still current.
 *
 * Concurrent 401 responses from the same generation therefore invalidate the
 * credential once and share the resulting refresh. A 401 from an older
 * generation cannot clear a newer credential, even if both contain the exact
 * same JWT string.
 */
export function invalidateJwtGeneration(generation: number): void {
  const matchesCached = cachedJwt?.generation === generation;
  const matchesRequest = tokenRequest?.generation === generation;

  if (!matchesCached && !matchesRequest) {
    return;
  }

  if (matchesCached) {
    cachedJwt = null;
  }

  if (matchesRequest) {
    tokenRequest = null;
    // Prevent the invalidated request from repopulating the cache.
    tokenGeneration += 1;
  }
}

/**
 * Unconditionally clear the in-memory JWT cache.
 *
 * Any token request already in flight is prevented from repopulating the
 * cache, and the next `getJwt` call starts a fresh request.
 */
export function invalidateJwt(): void {
  cachedJwt = null;
  tokenGeneration += 1;
  tokenRequest = null;
}
