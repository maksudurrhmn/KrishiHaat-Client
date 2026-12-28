export * from "./cn";

import { ApiClientError } from "@/lib/api/client";
import type { ApiErrorResponse } from "@/types";

/** Extract backend field errors (Zod) when present, otherwise the error message. */
export function getErrorMessage(
  error: unknown,
  fallback = "Something went wrong. Please try again.",
): string {
  if (error instanceof ApiClientError) {
    const data = error.data as ApiErrorResponse | undefined;
    const fieldErrors = data?.errors
      ? Object.values(data.errors).flat().filter(Boolean)
      : [];

    return fieldErrors.length > 0 ? fieldErrors.join(" ") : error.message;
  }

  return error instanceof Error ? error.message : fallback;
}

export function initials(name?: string): string {
  return (
    (name || "U")
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? "")
      .join("") || "U"
  );
}

/** Accept only safe same-origin relative paths (reject absolute and protocol-relative URLs). */
export function safeCallbackPath(value: string | null | undefined): string | null {
  if (
    !value ||
    !value.startsWith("/") ||
    value.startsWith("//") ||
    value.includes("\\") ||
    /[\r\n\t]/.test(value)
  ) {
    return null;
  }

  try {
    const url = new URL(value, "http://localhost");
    if (url.origin !== "http://localhost") return null;
    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return null;
  }
}

/**
 * Format currency in BDT (Bangladeshi Taka) using English numerals.
 */
export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "BDT",
    currencyDisplay: "narrowSymbol",
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(amount);
}

/**
 * Format weight in Kilograms
 */
export function formatWeight(kg: number): string {
  if (kg >= 1000) {
    return `${(kg / 1000).toFixed(1)} Ton`;
  }
  return `${kg} kg`;
}

/**
 * Format date into clean readable string
 */
export function formatDate(dateString: string | Date): string {
  const date = new Date(dateString);
  if (isNaN(date.getTime())) return "Invalid date";
  return new Intl.DateTimeFormat("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  }).format(date);
}
