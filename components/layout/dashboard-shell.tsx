'use client';

import { LayoutGrid, Settings, LogOut } from 'lucide-react';
import { signOut } from 'next-auth/react';
import { AppLayout } from '@/components/layout/app-layout';
import type { NavItem } from '@/components/layout/app-layout';

const NAV_ITEMS: NavItem[] = [
  {
    label: 'Journeys',
    href: '/journeys',
    icon: <LayoutGrid />,
  },
];

const BOTTOM_NAV_ITEMS: NavItem[] = [
  {
    label: 'Settings',
    href: '/settings',
    icon: <Settings />,
  },
];

interface DashboardShellProps {
  user: {
    id?: string;
    name?: string | null;
    email?: string | null;
    image?: string | null;
  };
  children: React.ReactNode;
}

export function DashboardShell({ user, children }: DashboardShellProps) {
  const initials = user.name
    ? user.name
        .split(' ')
        .map((n) => n[0])
        .join('')
        .toUpperCase()
        .slice(0, 2)
    : user.email?.[0]?.toUpperCase() ?? '?';

  const logo = (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src="/logos/prioris-horizontal-light.svg"
      alt="Prioris"
      className="h-5 w-auto"
    />
  );

  const sidebarFooter = (
    <div className="px-3 py-3">
      <div className="flex items-center gap-3 rounded-md px-2 py-2">
        <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary">
          {initials}
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium text-foreground">{user.name || 'User'}</p>
          <p className="truncate text-xs text-muted-foreground">{user.email}</p>
        </div>
        <button
          onClick={() => signOut({ callbackUrl: '/login' })}
          className="flex shrink-0 items-center justify-center rounded-md p-1.5 text-muted-foreground hover:bg-sidebar-accent hover:text-foreground transition-colors"
          aria-label="Sign out"
        >
          <LogOut className="size-4" />
        </button>
      </div>
    </div>
  );

  return (
    <AppLayout
      navItems={NAV_ITEMS}
      bottomNavItems={BOTTOM_NAV_ITEMS}
      logo={logo}
      sidebarFooter={sidebarFooter}
    >
      {children}
    </AppLayout>
  );
}
