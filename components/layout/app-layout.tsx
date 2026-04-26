"use client"

import * as React from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { cn } from "@/lib/utils"

// ─── Types ────────────────────────────────────────────────────────────────────

export interface NavItem {
  label: string
  href: string
  icon?: React.ReactNode
  badge?: string
}

export interface AppLayoutProps {
  /** Primary nav items — shown in sidebar */
  navItems?: NavItem[]
  /** Secondary nav items — shown at the bottom of the sidebar */
  bottomNavItems?: NavItem[]
  /** Logo / wordmark area */
  logo?: React.ReactNode
  /** Slot rendered at the very bottom of the sidebar (e.g. user profile) */
  sidebarFooter?: React.ReactNode
  /** Page content */
  children: React.ReactNode
}

// ─── Sidebar ──────────────────────────────────────────────────────────────────

function SidebarNavItem({ item }: { item: NavItem }) {
  const pathname = usePathname()
  const isActive = pathname === item.href || pathname.startsWith(item.href + "/")

  return (
    <Link
      href={item.href}
      className={cn(
        "flex items-center gap-3 rounded-md px-3 py-2 text-base font-medium transition-colors",
        "hover:bg-sidebar-accent hover:text-sidebar-foreground",
        isActive
          ? "bg-sidebar-accent text-sidebar-foreground"
          : "text-sidebar-foreground/70"
      )}
    >
      {item.icon && (
        <span className="flex items-center [&_svg]:size-4 shrink-0">
          {item.icon}
        </span>
      )}
      <span className="flex-1 truncate">{item.label}</span>
      {item.badge && (
        <span className="ml-auto rounded-full bg-primary/10 px-2 py-0.5 text-xs font-semibold text-primary">
          {item.badge}
        </span>
      )}
    </Link>
  )
}

// ─── Layout ───────────────────────────────────────────────────────────────────

/**
 * Root shell: fixed 240px sidebar + flex-1 scrollable main area.
 *
 * Usage:
 *   <AppLayout navItems={[...]} logo={<Logo />}>
 *     <PageContent />
 *   </AppLayout>
 */
export function AppLayout({
  navItems = [],
  bottomNavItems = [],
  logo,
  sidebarFooter,
  children,
}: AppLayoutProps) {
  return (
    <div className="flex h-screen overflow-hidden bg-background">
      {/* ── Sidebar ── */}
      <aside
        className={cn(
          "flex w-60 shrink-0 flex-col border-r border-sidebar-border bg-sidebar",
          "overflow-y-auto"
        )}
      >
        {/* Logo */}
        <div className="flex h-16 shrink-0 items-center border-b border-sidebar-border px-4">
          {logo ?? (
            <span className="text-lg font-semibold text-foreground tracking-tight">
              Prioris
            </span>
          )}
        </div>

        {/* Primary nav */}
        <nav className="flex flex-1 flex-col gap-1 p-3">
          {navItems.map((item) => (
            <SidebarNavItem key={item.href} item={item} />
          ))}
        </nav>

        {/* Bottom nav (settings, etc.) */}
        {bottomNavItems.length > 0 && (
          <div className="border-t border-sidebar-border p-3 flex flex-col gap-1">
            {bottomNavItems.map((item) => (
              <SidebarNavItem key={item.href} item={item} />
            ))}
          </div>
        )}

        {/* Sidebar footer (user profile, etc.) */}
        {sidebarFooter && (
          <div className="border-t border-sidebar-border">
            {sidebarFooter}
          </div>
        )}
      </aside>

      {/* ── Main ── */}
      <main className="flex flex-1 flex-col overflow-hidden">
        <div className="flex-1 overflow-y-auto">
          {children}
        </div>
      </main>
    </div>
  )
}

// ─── Page-level helpers ───────────────────────────────────────────────────────

/** Consistent page header: title + optional right-side actions */
export function PageHeader({
  title,
  description,
  actions,
  className,
}: {
  title: string
  description?: string
  actions?: React.ReactNode
  className?: string
}) {
  return (
    <div
      className={cn(
        "flex items-center justify-between gap-4 border-b border-border bg-card px-8 py-6",
        className
      )}
    >
      <div className="flex flex-col gap-1">
        <h1 className="text-3xl font-semibold text-foreground">{title}</h1>
        {description && (
          <p className="text-sm text-muted-foreground">{description}</p>
        )}
      </div>
      {actions && <div className="flex shrink-0 items-center gap-3">{actions}</div>}
    </div>
  )
}

/** Inner content area with consistent horizontal padding */
export function PageContent({
  className,
  children,
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cn("px-8 py-6", className)}>
      {children}
    </div>
  )
}
