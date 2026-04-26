import { auth } from '@/auth';
import { NextResponse } from 'next/server';
import { hasCompletedOnboarding } from '@/lib/auth/check-onboarding';

export default auth(async (req) => {
  const { pathname } = req.nextUrl;

  const publicRoutes = ['/', '/login', '/signup'];
  const isPublicRoute =
    publicRoutes.includes(pathname) ||
    pathname.startsWith('/api/auth') ||
    pathname.startsWith('/(marketing)');

  if (!req.auth && !isPublicRoute) {
    const signInUrl = new URL('/login', req.url);
    signInUrl.searchParams.set('callbackUrl', pathname);
    return NextResponse.redirect(signInUrl);
  }

  if (req.auth && (pathname === '/login' || pathname === '/signup')) {
    try {
      const isOnboarded = await hasCompletedOnboarding(req.auth.user.id);
      return NextResponse.redirect(new URL(isOnboarded ? '/journeys' : '/onboarding', req.url));
    } catch {
      return NextResponse.redirect(new URL('/journeys', req.url));
    }
  }

  if (req.auth && pathname.startsWith('/journeys')) {
    try {
      const isOnboarded = await hasCompletedOnboarding(req.auth.user.id);
      if (!isOnboarded) {
        return NextResponse.redirect(new URL('/onboarding', req.url));
      }
    } catch {
      // fail open
    }
  }

  return NextResponse.next();
});

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)',
  ],
};
