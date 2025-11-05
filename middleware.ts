import { NextRequest, NextResponse } from 'next/server';
import { JWTPayload } from '@/lib/auth';
import { error } from 'console';
import { verify } from './lib/verifytoken';
 

// Define protected routes and their required roles
const protectedRoutes = {
  '/owner': ['OWNER'],
  '/organiser': ['ORGANISER'],
  '/gatekeeper': ['GATEKEEPER']
};

// Public routes that don't require authentication
const publicRoutes = [
  '/',
  '/api/login',
  '/api/gatekeeper/login',
  '/api/register',
  // Login pages
  '/login',
  '/gatekeeper/login',
  '/organiser/visual-editor',
];

// API routes that require authentication
const protectedApiRoutes = [
  '/api/owner',
  '/api/organiser',
  '/api/gatekeeper/scan',
  '/api/events',
  '/api/bookings',
  '/api/auditoriums',
  '/api/owner/organiser',
  '/api/auditoriums/direct',
  '/api/food',
  '/api/user',
  '/api/notification',
  '/api/bulkevent',
  '/api/teams',
  '/api/isregistered'
];

function isPublicRoute(pathname: string): boolean {
  return publicRoutes.some(route =>
    pathname === route ||
    pathname.startsWith(route + '/') ||
    pathname.startsWith('/ticket/')
  );
}

function isProtectedApiRoute(pathname: string): boolean {
  return protectedApiRoutes.some(route =>
    pathname.startsWith(route) &&
    !pathname.includes('/login') &&
    !pathname.includes('/test') &&
    !pathname.includes('/direct')
  );
}

function getRequiredRole(pathname: string): string[] | null {
  // Skip login pages
  if (pathname.endsWith('/login')) {
    return null;
  }

  for (const [route, roles] of Object.entries(protectedRoutes)) {
    if (pathname.startsWith(route)) {
      return roles;
    }
  }
  return null;
}

function extractTokenFromRequest(request: NextRequest): string | null {
  const authHeader = request.headers.get('authorization') || '';
  if (authHeader.startsWith('Bearer ')) {
    return authHeader.substring(7);
  }
  return null;
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;


  // Skip middleware for static files and API routes that are public
  if (isPublicRoute(pathname)) {

    return NextResponse.next();
  }

  // Handle API route authentication
  if (isProtectedApiRoute(pathname)) {

    // Allow public GET access for event metadata and ticket-related data
    // This enables public ticket viewing and QR code scanning without authentication
    // Authenticated requests (with Authorization header) are still processed normally
    if (request.method === 'GET') {
      const hasAuthHeader = request.headers.get('authorization');
      
      // Public event listing and details for ticket viewing
      if (pathname === '/api/events' && !hasAuthHeader) {
        return NextResponse.next();
      }
      if (pathname.startsWith('/api/events/') && !pathname.endsWith('/scans') && !hasAuthHeader) {
        return NextResponse.next();
      }
      // Public group data for ticket display
      if (pathname.includes('/groups') && !hasAuthHeader) {
        return NextResponse.next();
      }
      // Public auditorium data for organiser selection
      if (pathname === '/api/auditoriums' && !hasAuthHeader) {
        return NextResponse.next();
      }
      if (pathname.startsWith('/api/auditoriums/') && !hasAuthHeader) {
        return NextResponse.next();
      }
      // Public booking data for ticket viewing (GET only)
      if (pathname.startsWith('/api/bookings/') && !hasAuthHeader) {
        return NextResponse.next();
      }
    }

    const token = extractTokenFromRequest(request);

    if (!token) {
      return NextResponse.json(
        { error: 'Authentication required', code: 'MISSING_TOKEN' },
        { status: 401 }
      );
    }
    const payload = await verify(token);
    const headers = new Headers(request.headers);
    console.log(payload);
    headers.set("user-id", payload["id"]);
    headers.set("user-role", payload["role"]);



    if (payload == "expired") {
      return NextResponse.json(
        { error: 'Expired Token', code: 'EXPIRED_TOKEN' },
        { status: 401 }
      );
    } else if (payload == "invalid") {
      return NextResponse.json(
        { error: 'Invalid Token', code: 'INVALID_TOKEN' },
        { status: 401 }
      );
    }



    return NextResponse.rewrite(request.url, {
      request: { headers },
    });


    return NextResponse.next();
  }

  // Handle page route authentication
  const requiredRoles = getRequiredRole(pathname);
  if (requiredRoles) {
    // NOTE: Page route authentication is handled client-side by individual page components
    // This approach allows for better UX with localStorage tokens and client-side navigation
    // Each protected page component should validate tokens and redirect to login if needed
    return NextResponse.next();
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - public folder
     */
    '/((?!_next/static|_next/image|favicon.ico|public/).*)',
  ],
  runtime: 'nodejs',
};
