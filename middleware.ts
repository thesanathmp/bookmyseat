import { NextRequest, NextResponse } from 'next/server';
import { verifyToken, verifyRefreshToken, JWTPayload } from '@/lib/auth';

// Define protected routes and their required roles
const protectedRoutes = {
  '/owner': ['OWNER'],
  '/organiser': ['ORGANISER'],
  '/gatekeeper': ['GATEKEEPER']
};

// Public routes that don't require authentication
const publicRoutes = [
  '/',
  '/api/gatekeeper/login',
  '/api/organiser/login',
  '/api/owner/login',
  '/api/bookings',
  '/api/auditoriums/direct',
  '/api/events/test',
  '/ticket',
  // Login pages
  '/organiser/login',
  '/owner/login',
  '/gatekeeper/login'
];

// API routes that require authentication
const protectedApiRoutes = [
  '/api/owner',
  '/api/organiser',
  '/api/gatekeeper/scan',
  '/api/events',
  '/api/bookings',
  '/api/auditoriums'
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
  const authHeader = request.headers.get('authorization');
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.substring(7);
  }
  
  // Check for tokens in cookies (for web routes)
  const authTokenCookie = request.cookies.get('auth_token');
  const refreshTokenCookie = request.cookies.get('refresh_token');
  
  // Return refresh token if available (we can verify it later)
  return authTokenCookie?.value || refreshTokenCookie?.value || null;
}

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  
  // Skip middleware for static files and API routes that are public
  if (isPublicRoute(pathname)) {
    return NextResponse.next();
  }
  
  // Handle API route authentication
  if (isProtectedApiRoute(pathname)) {
    // Allow public GET access for event metadata and auditorium lookups used by tickets
    if (request.method === 'GET') {
      if (pathname.startsWith('/api/events/') && !pathname.endsWith('/scans')) {
        return NextResponse.next();
      }
      if (pathname.startsWith('/api/auditoriums') || pathname.includes('/auditorium')) {
        return NextResponse.next();
      }
      if (pathname.includes('/groups')) {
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
    
    // For now, skip JWT verification due to Edge Runtime issues
    // TODO: Implement proper token verification when Edge Runtime supports crypto
    // The API handlers will do their own verification
    
    return NextResponse.next();
  }
  
  // Handle page route authentication
  const requiredRoles = getRequiredRole(pathname);
  if (requiredRoles) {
    const token = extractTokenFromRequest(request);
    
    if (!token) {
      // Redirect to appropriate login page
      if (pathname.startsWith('/owner')) {
        return NextResponse.redirect(new URL('/owner/login', request.url));
      } else if (pathname.startsWith('/organiser')) {
        return NextResponse.redirect(new URL('/organiser/login', request.url));
      } else if (pathname.startsWith('/gatekeeper')) {
        return NextResponse.redirect(new URL('/gatekeeper/login', request.url));
      }
      return NextResponse.redirect(new URL('/', request.url));
    }
    
    // For now, just check if token exists (we'll do proper verification in the page)
    // TODO: Add proper JWT verification here when Edge Runtime supports it
    // For now, we'll rely on the page components to verify tokens
    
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
