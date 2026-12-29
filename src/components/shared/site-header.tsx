"use client";

import { ButtonLink, Container } from "@/components/ui";
import { useAuth } from "@/providers/auth-provider";
import { ROLE_PREFIXES } from "@/components/features/dashboard/dashboard-nav";
import { cn, initials } from "@/lib/utils";
import type { UserRole } from "@/types";
import {
  ArrowRight,
  ChevronDown,
  LayoutDashboard,
  LogOut,
  Menu,
  Sprout,
  User,
  X,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

const NAV_LINKS = [
  { label: "Explore Harvest", href: "/harvests" },
  { label: "How It Works", href: "/#how-it-works" },
  { label: "AI Assistant", href: "/ai-assistant" },
  { label: "About", href: "/#about" },
] as const;

function dashboardHref(role?: string) {
  return ROLE_PREFIXES[role as UserRole] ?? ROLE_PREFIXES.user;
}

export function SiteHeader() {
  const { user, isAuthenticated, isAuthPending, signOut } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [hash, setHash] = useState("");
  const headerRef = useRef<HTMLElement>(null);
  const menuToggleRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const syncHash = () => setHash(window.location.hash);
    syncHash();
    window.addEventListener("hashchange", syncHash);
    return () => window.removeEventListener("hashchange", syncHash);
  }, [pathname]);

  const isActive = (href: string) =>
    href.startsWith("/#")
      ? pathname === "/" && hash === href.slice(1)
      : pathname === href || pathname.startsWith(`${href}/`);

  const closeMenu = () => setIsMenuOpen(false);
  const closeUserMenu = () => setIsUserMenuOpen(false);

  useEffect(() => {
    const closeMenus = () => {
      setIsMenuOpen(false);
      setIsUserMenuOpen(false);
    };
    const desktopQuery = window.matchMedia("(min-width: 1024px)");
    const onBreakpointChange = () => {
      if (desktopQuery.matches) closeMenus();
    };
    window.addEventListener("popstate", closeMenus);
    desktopQuery.addEventListener("change", onBreakpointChange);
    return () => {
      window.removeEventListener("popstate", closeMenus);
      desktopQuery.removeEventListener("change", onBreakpointChange);
    };
  }, []);

  useEffect(() => {
    if (!isMenuOpen && !isUserMenuOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (isMenuOpen) menuToggleRef.current?.focus();
        setIsMenuOpen(false);
        setIsUserMenuOpen(false);
      }
    };
    const onPointer = (e: MouseEvent) => {
      if (headerRef.current && !headerRef.current.contains(e.target as Node)) {
        setIsMenuOpen(false);
        setIsUserMenuOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onPointer);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onPointer);
    };
  }, [isMenuOpen, isUserMenuOpen]);

  const handleSignOut = async () => {
    if (isSigningOut) return;
    setIsSigningOut(true);
    closeUserMenu();
    closeMenu();
    try {
      await signOut();
      router.replace("/login");
      router.refresh();
    } finally {
      setIsSigningOut(false);
    }
  };

  const navHref = (href: string) => {
    if (href.startsWith("/#") && pathname === "/") return href.slice(1);
    return href;
  };

  const userMenu = isAuthenticated && user ? (
    <div className="relative">
      <button
        type="button"
        onClick={() => setIsUserMenuOpen((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={isUserMenuOpen}
        aria-controls="user-menu"
        className="inline-flex items-center gap-2 rounded-full border border-border-subtle bg-surface p-1 pr-2.5 text-sm font-medium text-text-main shadow-2xs transition-colors hover:bg-surface-hover"
      >
        <span className="relative flex h-8 w-8 items-center justify-center overflow-hidden rounded-full bg-accent-light text-xs font-semibold text-accent">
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
        <span className="hidden max-w-28 truncate sm:block">{user.name?.split(" ")[0] || "Account"}</span>
        <ChevronDown className="h-4 w-4 text-text-muted" aria-hidden="true" />
      </button>
      {isUserMenuOpen && (
        <div
          id="user-menu"
          role="menu"
          aria-label="User menu"
          className="absolute right-0 z-50 mt-2 w-52 rounded-xl border border-border-subtle bg-surface p-1.5 shadow-lg"
        >
          <Link
            role="menuitem"
            href={dashboardHref(user.role)}
            onClick={closeUserMenu}
            className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-text-main hover:bg-surface-hover"
          >
            <LayoutDashboard className="h-4 w-4 text-text-muted" aria-hidden="true" />
            My Dashboard
          </Link>
          <Link
            role="menuitem"
            href="/dashboard/profile"
            onClick={closeUserMenu}
            className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-text-main hover:bg-surface-hover"
          >
            <User className="h-4 w-4 text-text-muted" aria-hidden="true" />
            My Profile
          </Link>
          <div className="my-1 border-t border-border-subtle" />
          <button
            type="button"
            role="menuitem"
            onClick={() => void handleSignOut()}
            disabled={isSigningOut}
            className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-destructive hover:bg-surface-hover disabled:opacity-50"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
            {isSigningOut ? "Signing out..." : "Sign Out"}
          </button>
        </div>
      )}
    </div>
  ) : null;

  return (
    <header ref={headerRef} className="sticky top-0 z-50 w-full border-b border-border-subtle/80 bg-background/95 backdrop-blur">
      <Container className="flex h-16 items-center justify-between gap-2 sm:gap-4">
        <Link
          href="/"
          onClick={() => {
            closeMenu();
            closeUserMenu();
          }}
          className="inline-flex shrink-0 items-center gap-2.5 rounded-lg"
          aria-label="KrishiHaat — home"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-xs">
            <Sprout className="h-5 w-5" aria-hidden="true" />
          </span>
          <span className="text-lg font-semibold tracking-tight text-text-main">
            Krishi<span className="text-accent">Haat</span>
          </span>
        </Link>

        <nav aria-label="Primary" className="hidden items-center gap-1 lg:flex">
          {NAV_LINKS.map((link) => {
            const active = isActive(link.href);
            return (
              <Link
                key={link.href}
                href={navHref(link.href)}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "rounded-lg px-3 py-2 text-sm font-medium transition-colors hover:bg-surface-hover hover:text-text-main",
                  active
                    ? "bg-accent-light font-semibold text-primary"
                    : "text-text-muted",
                )}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          {!isAuthPending && !isAuthenticated && (
            <>
              <ButtonLink href="/login" variant="ghost" size="sm" onClick={closeMenu} className="px-2.5 sm:px-3 lg:px-4">
                Login
              </ButtonLink>
              <ButtonLink
                href="/register"
                size="sm"
                onClick={closeMenu}
                rightIcon={<ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />}
                className="hidden sm:inline-flex"
              >
                Register
              </ButtonLink>
            </>
          )}
          {!isAuthPending && userMenu}
          <button
            ref={menuToggleRef}
            type="button"
            onClick={() => {
              setIsMenuOpen((open) => !open);
              setIsUserMenuOpen(false);
            }}
            aria-expanded={isMenuOpen}
            aria-controls="mobile-navigation"
            aria-label={isMenuOpen ? "Close navigation menu" : "Open navigation menu"}
            className={cn(
              "inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-text-main hover:bg-surface-hover lg:hidden",
            )}
          >
            {isMenuOpen ? <X className="h-5 w-5" aria-hidden="true" /> : <Menu className="h-5 w-5" aria-hidden="true" />}
          </button>
        </div>
      </Container>

      <div
        id="mobile-navigation"
        className={cn("border-t border-border-subtle bg-background lg:hidden", isMenuOpen ? "block" : "hidden")}
      >
        <Container className="py-4">
          <nav aria-label="Mobile" className="flex flex-col gap-1">
            {NAV_LINKS.map((link) => {
              const active = isActive(link.href);
              return (
                <Link
                  key={link.href}
                  href={navHref(link.href)}
                  onClick={closeMenu}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "rounded-lg px-3 py-2.5 text-sm font-medium transition-colors hover:bg-surface-hover",
                    active
                      ? "bg-accent-light font-semibold text-primary"
                      : "text-text-main",
                  )}
                >
                  {link.label}
                </Link>
              );
            })}
            {!isAuthPending && !isAuthenticated && (
              <div className="mt-3 grid grid-cols-2 gap-2">
                <ButtonLink href="/login" variant="outline" size="md" onClick={closeMenu} className="w-full">
                  Login
                </ButtonLink>
                <ButtonLink href="/register" size="md" onClick={closeMenu} className="w-full">
                  Register
                </ButtonLink>
              </div>
            )}
            {!isAuthPending && isAuthenticated && user && (
              <div className="mt-3 border-t border-border-subtle pt-3">
                <p className="px-3 pb-2 text-xs font-medium uppercase tracking-wider text-text-muted">Account</p>
                <Link href={dashboardHref(user.role)} onClick={closeMenu} className="block rounded-lg px-3 py-2.5 text-sm font-medium text-text-main hover:bg-surface-hover">
                  My Dashboard
                </Link>
                <Link href="/dashboard/profile" onClick={closeMenu} className="block rounded-lg px-3 py-2.5 text-sm font-medium text-text-main hover:bg-surface-hover">
                  My Profile
                </Link>
                <button
                  type="button"
                  onClick={() => void handleSignOut()}
                  disabled={isSigningOut}
                  className="block w-full rounded-lg px-3 py-2.5 text-left text-sm font-medium text-destructive hover:bg-surface-hover disabled:opacity-50"
                >
                  {isSigningOut ? "Signing out..." : "Sign Out"}
                </button>
              </div>
            )}
          </nav>
        </Container>
      </div>
    </header>
  );
}
