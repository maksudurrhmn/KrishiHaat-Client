"use client";

import { Badge, Button } from "@/components/ui";
import { cn } from "@/lib/utils";
import { useAuth } from "@/providers/auth-provider";
import type { UserRole } from "@/types";
import {
  ArrowUpRight,
  Loader2,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Sprout,
  X,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  type ReactNode,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import {
  activeNavHref,
  LEGACY_DASHBOARDS,
  type DashboardNavItem,
  navItemsForRole,
  ROLE_LABELS,
  ROLE_PREFIXES,
} from "./dashboard-nav";

function initials(name?: string) {
  return (
    (name || "U")
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? "")
      .join("") || "U"
  );
}

function restrictedPrefixFor(pathname: string): string | null {
  return (
    Object.values(ROLE_PREFIXES).find(
      (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
    ) ?? null
  );
}

function SidebarContent({
  role,
  collapsed,
  onNavigate,
  onSignOut,
  isSigningOut,
  closeButtonRef,
}: {
  role: UserRole;
  collapsed: boolean;
  onNavigate: () => void;
  onSignOut: () => void;
  isSigningOut: boolean;
  closeButtonRef?: React.RefObject<HTMLButtonElement | null>;
}) {
  const pathname = usePathname();
  const items = navItemsForRole(role);
  const activeHref = activeNavHref(pathname, items);

  const linkClass = (href: string) =>
    cn(
      "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
      collapsed && "justify-center px-0",
      activeHref === href
        ? "bg-accent-light font-semibold text-primary"
        : "text-text-muted hover:bg-surface-hover hover:text-text-main",
    );

  return (
    <div className="flex h-full flex-col">
      {closeButtonRef ? (
        <div className="flex h-14 items-center justify-between border-b border-border-subtle px-4">
          <Link
            href="/"
            onClick={onNavigate}
            className="inline-flex items-center gap-2.5 rounded-lg"
            aria-label="KrishiHaat — home"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <Sprout className="h-4 w-4" aria-hidden="true" />
            </span>
            <span className="text-base font-semibold tracking-tight text-text-main">
              Krishi<span className="text-accent">Haat</span>
            </span>
          </Link>
          <button
            ref={closeButtonRef}
            type="button"
            onClick={onNavigate}
            aria-label="Close navigation"
            className="rounded-lg p-1.5 text-text-muted hover:bg-surface-hover hover:text-text-main"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
      ) : (
        <div
          className={cn(
            "flex h-16 items-center border-b border-border-subtle",
            collapsed ? "justify-center" : "px-5",
          )}
        >
          <Link
            href="/"
            title={collapsed ? "KrishiHaat — home" : undefined}
            aria-label="KrishiHaat — home"
            className="inline-flex items-center gap-2.5 rounded-lg"
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-xs">
              <Sprout className="h-5 w-5" aria-hidden="true" />
            </span>
            {!collapsed && (
              <span className="text-lg font-semibold tracking-tight text-text-main">
                Krishi<span className="text-accent">Haat</span>
              </span>
            )}
          </Link>
        </div>
      )}

      <nav
        aria-label="Dashboard navigation"
        className="flex-1 overflow-y-auto px-3 py-4"
      >
        <ul className="space-y-1">
          {items.map((item: DashboardNavItem) => (
            <li key={item.href}>
              <Link
                href={item.href}
                onClick={onNavigate}
                aria-current={activeHref === item.href ? "page" : undefined}
                aria-label={collapsed ? item.label : undefined}
                title={collapsed ? item.label : undefined}
                className={linkClass(item.href)}
              >
                <item.icon className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
                {!collapsed && <span>{item.label}</span>}
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      <div className="border-t border-border-subtle p-3">
        <Button
          type="button"
          variant="ghost"
          size="md"
          isLoading={isSigningOut}
          onClick={onSignOut}
          title={collapsed ? "Sign Out" : undefined}
          aria-label={collapsed ? "Sign Out" : undefined}
          className={cn(
            "w-full text-destructive hover:bg-surface-hover",
            collapsed ? "justify-center px-0" : "justify-start",
          )}
          leftIcon={<LogOut className="h-[18px] w-[18px]" aria-hidden="true" />}
        >
          {!collapsed && "Sign Out"}
        </Button>
      </div>
    </div>
  );
}

export function DashboardShell({ children }: { children: ReactNode }) {
  const { user, isAuthenticated, isAuthPending, signOut } = useAuth();
  const pathname = usePathname();
  const router = useRouter();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);
  const hamburgerRef = useRef<HTMLButtonElement>(null);
  const drawerCloseRef = useRef<HTMLButtonElement>(null);

  const restrictedPrefix = restrictedPrefixFor(pathname);
  const isAllowed =
    !isAuthPending &&
    isAuthenticated &&
    user !== null &&
    (restrictedPrefix === null || ROLE_PREFIXES[user.role] === restrictedPrefix);

  useEffect(() => {
    if (isAuthPending) return;

    if (!isAuthenticated || !user) {
      router.replace(`/login?callbackURL=${encodeURIComponent(pathname)}`);
      return;
    }

    if (
      restrictedPrefix !== null &&
      ROLE_PREFIXES[user.role] !== restrictedPrefix
    ) {
      // ponytail: admin still serves the legacy dashboard until migrated.
      router.replace(LEGACY_DASHBOARDS[user.role]);
    }
  }, [isAuthPending, isAuthenticated, pathname, restrictedPrefix, router, user]);

  const closeMobileDrawer = useCallback((restoreFocus: boolean) => {
    setMobileOpen(false);
    if (restoreFocus) hamburgerRef.current?.focus();
  }, []);

  useEffect(() => {
    if (!mobileOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    drawerCloseRef.current?.focus();

    const media = window.matchMedia("(min-width: 1024px)");
    const onDesktop = () => {
      if (media.matches) setMobileOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") closeMobileDrawer(true);
    };

    media.addEventListener("change", onDesktop);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      media.removeEventListener("change", onDesktop);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [mobileOpen, closeMobileDrawer]);

  const handleSignOut = async () => {
    setIsSigningOut(true);
    try {
      await signOut();
      router.replace("/login");
      router.refresh();
    } finally {
      setIsSigningOut(false);
    }
  };

  if (!isAllowed || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="flex items-center gap-2 text-sm text-text-muted" role="status">
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          Loading dashboard...
        </div>
      </div>
    );
  }

  const items = navItemsForRole(user.role);
  const activeHref = activeNavHref(pathname, items);
  const pageTitle = items.find((item) => item.href === activeHref)?.label ?? "Dashboard";

  return (
    <div className="min-h-screen bg-background text-text-main">
      <header className="fixed inset-x-0 top-0 z-50 h-16 border-b border-border-subtle bg-surface">
        <div className="flex h-full items-center justify-between gap-3 px-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-2">
            <button
              ref={hamburgerRef}
              type="button"
              onClick={() => setMobileOpen((open) => !open)}
              aria-label={mobileOpen ? "Close navigation" : "Open navigation"}
              aria-expanded={mobileOpen}
              aria-controls="dashboard-mobile-nav"
              className="rounded-lg p-2 text-text-main hover:bg-surface-hover lg:hidden"
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => setCollapsed((value) => !value)}
              aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
              aria-pressed={collapsed}
              title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
              className="hidden rounded-lg p-2 text-text-muted hover:bg-surface-hover hover:text-text-main lg:inline-flex"
            >
              {collapsed ? (
                <PanelLeftOpen className="h-5 w-5" aria-hidden="true" />
              ) : (
                <PanelLeftClose className="h-5 w-5" aria-hidden="true" />
              )}
            </button>
            <div className="min-w-0 truncate text-sm font-semibold text-text-main">
              <span className="hidden text-text-muted sm:inline">Dashboard / </span>
              {pageTitle}
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <Link
              href="/"
              className="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-medium text-text-muted transition-colors hover:bg-surface-hover hover:text-text-main"
            >
              <span className="hidden sm:inline">View Website</span>
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              <span className="sr-only sm:hidden">View Website</span>
            </Link>

            <div className="flex items-center gap-2.5 border-l border-border-subtle pl-2 sm:pl-3">
              <span className="relative flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-full bg-accent-light text-xs font-semibold text-accent">
                {user.image ? (
                  <Image
                    src={user.image}
                    alt={user.name ? `${user.name} avatar` : "User avatar"}
                    fill
                    unoptimized
                    sizes="32px"
                    className="object-cover"
                  />
                ) : (
                  initials(user.name)
                )}
              </span>
              <div className="hidden text-right sm:block">
                <p className="max-w-32 truncate text-xs font-semibold leading-tight text-text-main">
                  {user.name}
                </p>
                <Badge variant="neutral" className="mt-0.5 px-2 py-0 text-[10px]">
                  {ROLE_LABELS[user.role]}
                </Badge>
              </div>
            </div>
          </div>
        </div>
      </header>

      <aside
        aria-label="Sidebar"
        className={cn(
          "fixed bottom-0 left-0 top-16 z-30 hidden border-r border-border-subtle bg-surface transition-[width] duration-200 ease-out motion-reduce:transition-none lg:block",
          collapsed ? "w-[4.5rem]" : "w-64",
        )}
      >
        <SidebarContent
          role={user.role}
          collapsed={collapsed}
          onNavigate={() => undefined}
          onSignOut={() => void handleSignOut()}
          isSigningOut={isSigningOut}
        />
      </aside>

      {mobileOpen && (
        <button
          type="button"
          aria-label="Close navigation"
          onClick={() => closeMobileDrawer(true)}
          className="fixed inset-x-0 bottom-0 top-16 z-30 bg-black/40 lg:hidden"
        />
      )}

      <aside
        id="dashboard-mobile-nav"
        role="dialog"
        aria-modal="true"
        aria-label="Navigation menu"
        inert={!mobileOpen}
        className={cn(
          "fixed bottom-0 left-0 top-16 z-40 w-64 border-r border-border-subtle bg-surface shadow-lg transition-transform duration-200 ease-out motion-reduce:transition-none lg:hidden",
          mobileOpen ? "translate-x-0" : "-translate-x-full",
        )}
      >
        <SidebarContent
          role={user.role}
          collapsed={false}
          onNavigate={() => closeMobileDrawer(false)}
          onSignOut={() => void handleSignOut()}
          isSigningOut={isSigningOut}
          closeButtonRef={drawerCloseRef}
        />
      </aside>

      <main
        className={cn(
          "pt-16 transition-[padding] duration-200 ease-out motion-reduce:transition-none",
          collapsed ? "lg:pl-[4.5rem]" : "lg:pl-64",
        )}
      >
        <div className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {children}
        </div>
      </main>
    </div>
  );
}
