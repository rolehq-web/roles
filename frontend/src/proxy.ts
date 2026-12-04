/* Runs before a page renders: sends visitors without a session from the app and the verification
   screens to the login page. The login and sign-up pages always open (even with a saved session):
   where a user goes is decided only after they log in, from their verification status.
   The real check is the token on every API call; this only avoids flashing a page they can't use. */
import { NextResponse, type NextRequest } from 'next/server';
import { ROUTES, SESSION_COOKIE } from '@/constants/routes';

export function proxy(request: NextRequest) {
  const hasSession = request.cookies.get(SESSION_COOKIE)?.value === '1';
  if (!hasSession) return NextResponse.redirect(new URL(ROUTES.login, request.url));
  return NextResponse.next();
}

export const config = {
  matcher: ['/dashboard/:path*', '/onboarding/:path*'],
};
