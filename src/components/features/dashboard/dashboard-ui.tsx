"use client";

import { Badge, Button, type BadgeVariant } from "@/components/ui";
import { cn } from "@/lib/utils";
import type { BatchStatus } from "@/types";
import type { LucideIcon } from "lucide-react";
import { AlertCircle, Inbox, RefreshCw } from "lucide-react";
import { useEffect, useId, useRef, type ReactNode } from "react";

export function PageHeader({
  eyebrow,
  title,
  description,
  action,
}: {
  eyebrow?: ReactNode;
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
      <div>
        {eyebrow ? <div className="mb-2 flex flex-wrap items-center gap-2">{eyebrow}</div> : null}
        <h1 className="text-2xl font-bold tracking-tight text-text-main">{title}</h1>
        {description ? <p className="mt-1 text-sm text-text-muted">{description}</p> : null}
      </div>
      {action ? <div className="flex shrink-0 flex-wrap items-center gap-2 self-start">{action}</div> : null}
    </div>
  );
}

export function StatCard({
  label,
  value,
  icon: Icon,
  hint,
}: {
  label: string;
  value: ReactNode;
  icon?: LucideIcon;
  hint?: string;
}) {
  return (
    <div className="rounded-xl border border-border-subtle bg-surface p-5 shadow-2xs">
      <div className="flex items-start justify-between gap-3">
        <p className="text-xs font-medium uppercase tracking-wider text-text-muted">{label}</p>
        {Icon ? (
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-accent-light text-accent">
            <Icon className="h-4 w-4" aria-hidden="true" />
          </span>
        ) : null}
      </div>
      <p className="mt-2 text-2xl font-bold tracking-tight text-primary">{value}</p>
      {hint ? <p className="mt-1 text-xs text-text-muted">{hint}</p> : null}
    </div>
  );
}

export function LoadingBlock({ label = "Loading..." }: { label?: string }) {
  return (
    <div className="rounded-xl border border-border-subtle bg-surface py-12 text-center" role="status">
      <div className="mx-auto h-6 w-6 animate-spin rounded-full border-2 border-border-subtle border-t-primary" />
      <p className="mt-3 text-sm text-text-muted">{label}</p>
    </div>
  );
}

export function ErrorBlock({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-xl border border-destructive/30 bg-destructive/10 p-6 text-center text-sm text-destructive">
      <AlertCircle className="h-5 w-5" aria-hidden="true" />
      <p>{message}</p>
      {onRetry ? (
        <Button variant="outline" size="sm" onClick={onRetry}>
          Retry
        </Button>
      ) : null}
    </div>
  );
}

export function EmptyBlock({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="rounded-xl border border-border-subtle bg-surface px-6 py-12 text-center">
      <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-surface-hover text-text-muted">
        <Inbox className="h-6 w-6" aria-hidden="true" />
      </span>
      <p className="mt-4 text-sm font-medium text-text-main">{title}</p>
      {description ? <p className="mx-auto mt-1 max-w-md text-sm text-text-muted">{description}</p> : null}
      {action ? <div className="mt-5 flex justify-center">{action}</div> : null}
    </div>
  );
}

export function Card({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("rounded-xl border border-border-subtle bg-surface p-5 sm:p-6 shadow-2xs", className)}>
      {children}
    </section>
  );
}

export function CardTitle({ children, className }: { children: ReactNode; className?: string }) {
  return <h2 className={cn("text-base font-semibold text-text-main", className)}>{children}</h2>;
}

export function RefreshButton({
  onClick,
  isLoading,
  label = "Refresh",
}: {
  onClick: () => void;
  isLoading?: boolean;
  label?: string;
}) {
  return (
    <Button
      variant="outline"
      size="sm"
      isLoading={isLoading}
      onClick={onClick}
      leftIcon={<RefreshCw className="h-4 w-4" aria-hidden="true" />}
    >
      {label}
    </Button>
  );
}

export function StatusBadge({
  kind,
  value,
}: {
  kind: "order" | "payment";
  value: string;
}) {
  const v = value.toLowerCase();
  const variant =
    kind === "payment"
      ? v === "paid"
        ? "accent"
        : v === "refund_pending"
          ? "destructive"
          : "neutral"
      : v === "confirmed" || v === "dispatched" || v === "delivered"
        ? v === "confirmed"
          ? "accent"
          : "primary"
        : v === "failed" || v === "cancelled"
          ? "destructive"
          : "neutral";
  const label = (kind === "payment" ? "Payment: " : "Order: ") + value.replace(/_/g, " ");
  return <Badge variant={variant}>{label}</Badge>;
}

export function BatchStatusBadge({ status }: { status: BatchStatus }) {
  const variant: BadgeVariant =
    status === "open"
      ? "accent"
      : status === "closed"
        ? "neutral"
        : status === "cancelled"
          ? "destructive"
          : "primary";

  return <Badge variant={variant}>{status.charAt(0).toUpperCase() + status.slice(1)}</Badge>;
}

export function ConfirmDialog({
  title,
  description,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  variant = "destructive",
  isLoading = false,
  onConfirm,
  onCancel,
}: {
  title: string;
  description: ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: "primary" | "destructive";
  isLoading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const titleId = useId();
  const descriptionId = useId();
  const cancelRef = useRef<HTMLButtonElement>(null);
  const onCancelRef = useRef(onCancel);
  const isLoadingRef = useRef(isLoading);

  useEffect(() => {
    onCancelRef.current = onCancel;
    isLoadingRef.current = isLoading;
  }, [onCancel, isLoading]);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    const previouslyFocused = document.activeElement as HTMLElement | null;
    document.body.style.overflow = "hidden";
    cancelRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !isLoadingRef.current) {
        onCancelRef.current();
      }
    };
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
      previouslyFocused?.focus();
    };
  }, []);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      onClick={() => {
        if (!isLoading) onCancel();
      }}
    >
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={descriptionId}
        onClick={(event) => event.stopPropagation()}
        className="w-full max-w-md rounded-2xl border border-border-subtle bg-surface p-6 shadow-lg"
      >
        <h2 id={titleId} className="text-lg font-bold text-text-main">
          {title}
        </h2>
        <div id={descriptionId} className="mt-2 text-sm leading-6 text-text-muted">
          {description}
        </div>
        <div className="mt-6 flex flex-wrap justify-end gap-2">
          <Button
            ref={cancelRef}
            variant="outline"
            size="sm"
            disabled={isLoading}
            onClick={onCancel}
          >
            {cancelLabel}
          </Button>
          <Button
            variant={variant}
            size="sm"
            isLoading={isLoading}
            onClick={onConfirm}
          >
            {confirmLabel}
          </Button>
        </div>
      </div>
    </div>
  );
}
