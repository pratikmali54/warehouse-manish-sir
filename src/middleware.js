import { NextResponse } from 'next/server';

const PROTECTED_PREFIXES = [
  '/dashboard',
  '/masters',
  '/vendors',
  '/purchases',
  '/inventory',
  '/warehouses',
  '/sales',
  '/dispatch',
  '/reports',
  '/settings',
  '/notifications',
  '/audit-logs',
];

export function middleware(request) {
  const { pathname } = request.nextUrl;

  if (pathname === '/') {
    const hasCookie = request.cookies.get('wms_session')?.value;
    return NextResponse.redirect(new URL(hasCookie ? '/dashboard' : '/login', request.url));
  }

  const isProtected = PROTECTED_PREFIXES.some((p) => pathname === p || pathname.startsWith(`${p}/`));
  if (isProtected) {
    const token = request.cookies.get('wms_session')?.value;
    if (!token) {
      const loginUrl = new URL('/login', request.url);
      loginUrl.searchParams.set('next', pathname);
      return NextResponse.redirect(loginUrl);
    }
  }

  const response = NextResponse.next();
  if (isProtected) {
    response.headers.set('X-Robots-Tag', 'noindex, nofollow, noarchive');
  }
  return response;
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|cursors|icons|wms-logo.svg).*)'],
};
