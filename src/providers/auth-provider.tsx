"use client";

import { useQueryClient } from "@tanstack/react-query";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { authClient } from "@/lib/auth/client";
import { invalidateJwt } from "@/lib/auth/token";
import type { AuthSession, AuthUser, UserRole } from "@/types";

export interface SignInInput {
  email: string;
  password: string;
  callbackURL?: string;
  rememberMe?: boolean;
}

export interface SignUpInput {
  name: string;
  email: string;
  password: string;
  phone: string;
  district: string;
  role?: "user" | "operator";
  address?: string;
  farmName?: string;
  image?: string;
  callbackURL?: string;
  rememberMe?: boolean;
}

export type SignInResult = Awaited<
  ReturnType<typeof authClient.signIn.email>
>;
export type SignUpResult = Awaited<
  ReturnType<typeof authClient.signUp.email>
>;
export type SignOutResult = Awaited<ReturnType<typeof authClient.signOut>>;

export interface AuthContextValue {
  user: AuthUser | null;
  session: AuthSession | null;
  isPending: boolean;
  isAuthPending: boolean;
  isAuthenticated: boolean;
  signIn: (input: SignInInput) => Promise<SignInResult>;
  signUp: (input: SignUpInput) => Promise<SignUpResult>;
  signOut: () => Promise<SignOutResult>;
  refetch: () => Promise<void>;
}

interface AuthProviderProps {
  children: ReactNode;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

type SessionData = ReturnType<typeof authClient.useSession>["data"];
type MaskSource = "sign-in" | "sign-up" | "sign-out";
type MaskPhase = "action" | "refreshing" | "settled";

interface SessionMask {
  id: number;
  source: MaskSource;
  phase: MaskPhase;
  /**
   * Identity that was visible when the transition started. Authenticated data
   * with this same fingerprint is stale until a fresh session confirms a
   * different session (or, after a failed sign-out, confirms the same one).
   */
  previousFingerprint: string | null;
  completedRefreshes: number;
  refreshObserved: boolean;
  /**
   * A failed sign-out can be reconciled by a later refresh attempt even if
   * the server still reports the same authenticated session or the refresh
   * itself fails. Once reconciliation settles, the public session state is
   * restored instead of leaving the provider masked indefinitely.
   */
  allowSameIdentityAfterRefresh: boolean;
  reconciliationDone: boolean;
}

function getSessionFingerprint(data: SessionData | null | undefined): string | null {
  const user = data?.user;
  const session = data?.session;

  if (!user?.id || !session) {
    return null;
  }

  return `${user.id}:${session.id}`;
}

function getAuthenticatedUserId(
  data: SessionData | null | undefined,
): string | null {
  const user = data?.user;
  const session = data?.session;

  return user?.id && session ? user.id : null;
}

function toIsoString(value: Date | string): string {
  return value instanceof Date ? value.toISOString() : value;
}

export function AuthProvider({ children }: AuthProviderProps) {
  const queryClient = useQueryClient();
  const {
    data,
    isPending,
    isRefetching,
    error: sessionError,
    refetch: refetchSession,
  } = authClient.useSession();
  const [mask, setMask] = useState<SessionMask | null>(null);
  const nextMaskIdRef = useRef(0);
  const latestDataRef = useRef<SessionData>(data);
  const lastSyncedUserIdRef = useRef<string | null | undefined>(undefined);

  useEffect(() => {
    latestDataRef.current = data;
  }, [data]);

  const rawUser = data?.user ?? null;
  const rawSession = data?.session ?? null;

  const user = useMemo<AuthUser | null>(() => {
    if (!rawUser) {
      return null;
    }

    const role: UserRole =
      rawUser.role === "operator" || rawUser.role === "admin"
        ? rawUser.role
        : "user";

    return {
      id: rawUser.id,
      name: rawUser.name,
      email: rawUser.email,
      emailVerified: rawUser.emailVerified === true,
      image: rawUser.image ?? null,
      role,
      phone: rawUser.phone ?? null,
      district: rawUser.district ?? null,
      address: rawUser.address ?? null,
      farmName: rawUser.farmName ?? null,
      isVerified: rawUser.isVerified === true,
      applicationStatus:
        rawUser.applicationStatus === "pending" ||
        rawUser.applicationStatus === "verified" ||
        rawUser.applicationStatus === "rejected"
          ? rawUser.applicationStatus
          : null,
      createdAt: toIsoString(rawUser.createdAt),
      updatedAt: toIsoString(rawUser.updatedAt),
    };
  }, [rawUser]);

  const session = useMemo<AuthSession | null>(() => {
    if (!rawSession) {
      return null;
    }

    return {
      id: rawSession.id,
      token: rawSession.token,
      userId: rawSession.userId,
      expiresAt: toIsoString(rawSession.expiresAt),
      ipAddress: rawSession.ipAddress ?? null,
      userAgent: rawSession.userAgent ?? null,
      createdAt: toIsoString(rawSession.createdAt),
      updatedAt: toIsoString(rawSession.updatedAt),
    };
  }, [rawSession]);

  const hasMask = mask !== null;
  const visibleUser = hasMask ? null : user;
  const visibleSession = hasMask ? null : session;
  const isAuthenticated = Boolean(visibleUser && visibleSession);
  const transitionPending =
    mask?.phase === "action" || mask?.phase === "refreshing";
  const isAuthPending = isPending || transitionPending;

  const createMask = useCallback(
    (source: MaskSource, phase: MaskPhase): number => {
      const id = nextMaskIdRef.current + 1;
      nextMaskIdRef.current = id;

      setMask({
        id,
        source,
        phase,
        previousFingerprint: getSessionFingerprint(latestDataRef.current),
        completedRefreshes: 0,
        refreshObserved: false,
        allowSameIdentityAfterRefresh: false,
        reconciliationDone: false,
      });

      return id;
    },
    [],
  );

  const runMaskedRefresh = useCallback(
    async (maskId: number): Promise<void> => {
      try {
        await refetchSession();
      } catch (error) {
        setMask((current) => {
          if (!current || current.id !== maskId) {
            return current;
          }

          return {
            ...current,
            phase: "settled",
            refreshObserved: false,
          };
        });
        throw error;
      }

      setMask((current) => {
        if (!current || current.id !== maskId) {
          return current;
        }

        return {
          ...current,
          phase: "settled",
          refreshObserved: false,
          completedRefreshes: current.completedRefreshes + 1,
        };
      });
    },
    [refetchSession],
  );

  // Track refresh completions that were triggered by Better Auth itself (for
  // example its post-sign-out refresh or focus/broadcast refreshes).
  const previousRefetchingRef = useRef(isRefetching);

  useEffect(() => {
    const wasRefetching = previousRefetchingRef.current;
    previousRefetchingRef.current = isRefetching;

    if (!wasRefetching && isRefetching) {
      queueMicrotask(() => {
        setMask((current) =>
          current && current.phase === "settled"
            ? { ...current, refreshObserved: true }
            : current,
        );
      });
    } else if (wasRefetching && !isRefetching) {
      queueMicrotask(() => {
        setMask((current) =>
          current && current.phase === "settled" && current.refreshObserved
            ? {
                ...current,
                refreshObserved: false,
                completedRefreshes: current.completedRefreshes + 1,
              }
            : current,
        );
      });
    }
  }, [isRefetching]);

  // Clear provider-managed masking only after a fresh session response
  // confirms that stale authenticated data cannot be restored.
  useEffect(() => {
    if (!mask || mask.phase !== "settled") {
      return;
    }

    if (isPending || isRefetching) {
      return;
    }

    const fingerprint = getSessionFingerprint(data);
    const isSignedOut = fingerprint === null;
    let shouldClear = false;

    if (mask.source === "sign-out") {
      if (isSignedOut) {
        shouldClear = true;
      } else if (
        mask.allowSameIdentityAfterRefresh &&
        mask.reconciliationDone
      ) {
        // A failed sign-out attempt has finished revalidating (even if that
        // revalidation failed). Restore Better Auth's actual public session
        // state rather than leaving a permanent provider mask behind.
        shouldClear = true;
      } else if (!sessionError) {
        shouldClear =
          mask.completedRefreshes > 0 &&
          (mask.allowSameIdentityAfterRefresh ||
            fingerprint !== mask.previousFingerprint);
      }
    } else if (!sessionError && mask.completedRefreshes > 0) {
      shouldClear = isSignedOut || fingerprint !== mask.previousFingerprint;
    }

    if (!shouldClear) {
      return;
    }

    const maskId = mask.id;
    queueMicrotask(() => {
      setMask((current) => (current?.id === maskId ? null : current));
    });
  }, [data, isPending, isRefetching, mask, sessionError]);

  // Clean up JWT and query caches when an external refresh changes the
  // authenticated identity. Provider-driven transitions already perform this
  // cleanup and keep the baseline in sync while masked.
  useEffect(() => {
    if (isPending) {
      return;
    }

    const currentUserId = getAuthenticatedUserId(data);

    if (hasMask) {
      lastSyncedUserIdRef.current = currentUserId;
      return;
    }

    const previousUserId = lastSyncedUserIdRef.current;

    if (previousUserId === undefined) {
      lastSyncedUserIdRef.current = currentUserId;
      return;
    }

    if (previousUserId === currentUserId) {
      return;
    }

    lastSyncedUserIdRef.current = currentUserId;
    invalidateJwt();
    queryClient.clear();
  }, [data, hasMask, isPending, queryClient]);

  const resetSessionAfterAuthChange = useCallback(
    async (source: "sign-in" | "sign-up"): Promise<void> => {
      const maskId = createMask(source, "refreshing");
      invalidateJwt();
      queryClient.clear();
      await runMaskedRefresh(maskId);
    },
    [createMask, queryClient, runMaskedRefresh],
  );

  const refetch = useCallback(async (): Promise<void> => {
    if (!mask) {
      await refetchSession();
      return;
    }

    if (mask.phase === "action") {
      await refetchSession();
      return;
    }

    const maskId = mask.id;
    setMask((current) =>
      current && current.id === maskId
        ? { ...current, phase: "refreshing", refreshObserved: false }
        : current,
    );
    await runMaskedRefresh(maskId);
  }, [mask, refetchSession, runMaskedRefresh]);

  const signIn = useCallback(
    async (input: SignInInput): Promise<SignInResult> => {
      invalidateJwt();

      try {
        const result = await authClient.signIn.email(
          {
            email: input.email,
            password: input.password,
            ...(input.callbackURL !== undefined
              ? { callbackURL: input.callbackURL }
              : {}),
            ...(input.rememberMe !== undefined
              ? { rememberMe: input.rememberMe }
              : {}),
          },
          { disableSignal: true },
        );

        invalidateJwt();

        if (!result.error) {
          await resetSessionAfterAuthChange("sign-in");
        }

        return result;
      } catch (error) {
        invalidateJwt();
        throw error;
      }
    },
    [resetSessionAfterAuthChange],
  );

  const signUp = useCallback(
    async (input: SignUpInput): Promise<SignUpResult> => {
      const role: string = input.role ?? "user";

      if (role !== "user" && role !== "operator") {
        throw new Error(
          "Only buyer and operator accounts can be registered.",
        );
      }

      invalidateJwt();

      try {
        const result = await authClient.signUp.email(
          {
            name: input.name,
            email: input.email,
            password: input.password,
            role,
            phone: input.phone,
            district: input.district,
            ...(input.address !== undefined ? { address: input.address } : {}),
            ...(input.farmName !== undefined ? { farmName: input.farmName } : {}),
            ...(input.image !== undefined ? { image: input.image } : {}),
            ...(input.callbackURL !== undefined
              ? { callbackURL: input.callbackURL }
              : {}),
            ...(input.rememberMe !== undefined
              ? { rememberMe: input.rememberMe }
              : {}),
          },
          { disableSignal: true },
        );

        invalidateJwt();

        if (!result.error) {
          await resetSessionAfterAuthChange("sign-up");
        }

        return result;
      } catch (error) {
        invalidateJwt();
        throw error;
      }
    },
    [resetSessionAfterAuthChange],
  );

  const signOut = useCallback(async (): Promise<SignOutResult> => {
    const maskId = createMask("sign-out", "action");
    invalidateJwt();
    queryClient.clear();

    const reconcileFailedSignOut = async (): Promise<void> => {
      setMask((current) => {
        if (!current || current.id !== maskId) {
          return current;
        }

        return {
          ...current,
          phase: "refreshing",
          refreshObserved: false,
          allowSameIdentityAfterRefresh: true,
          reconciliationDone: false,
        };
      });

      try {
        // A failed/lost sign-out response is uncertain: deliberately
        // revalidate the server session before deciding whether to restore
        // the previous session or remain signed out.
        await runMaskedRefresh(maskId);
      } catch {
        // runMaskedRefresh has already moved the mask to a safe settled state.
      } finally {
        setMask((current) => {
          if (!current || current.id !== maskId) {
            return current;
          }

          return {
            ...current,
            reconciliationDone: true,
          };
        });
      }
    };

    try {
      // Keep Better Auth's default sign-out behavior so its own session
      // signal and cross-tab notification are emitted on success.
      const result = await authClient.signOut();

      invalidateJwt();
      queryClient.clear();

      if (result.error) {
        await reconcileFailedSignOut();
      } else {
        setMask((current) => {
          if (!current || current.id !== maskId) {
            return current;
          }

          return {
            ...current,
            phase: "settled",
            refreshObserved: false,
            allowSameIdentityAfterRefresh: false,
          };
        });
      }

      return result;
    } catch (error) {
      invalidateJwt();
      queryClient.clear();
      await reconcileFailedSignOut();
      throw error;
    }
  }, [createMask, queryClient, runMaskedRefresh]);

  const value = useMemo<AuthContextValue>(
    () => ({
      user: visibleUser,
      session: visibleSession,
      isPending: isAuthPending,
      isAuthPending,
      isAuthenticated,
      signIn,
      signUp,
      signOut,
      refetch,
    }),
    [
      visibleUser,
      visibleSession,
      isAuthPending,
      isAuthenticated,
      signIn,
      signUp,
      signOut,
      refetch,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider.");
  }

  return context;
}
