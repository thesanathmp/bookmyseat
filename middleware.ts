import { NextRequest, NextResponse } from 'next/server';
import { JWTPayload } from '@/lib/auth';
import { error } from 'console';
import { verify } from './lib/verifytoken';
import { cookies } from 'next/headers';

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
  '/login',
  '/owner/login',
  '/gatekeeper/login',
  // TEMP: Allow owner dashboard without auth
  '/owner/dashboard'
];

// API routes that require authentication
const protectedApiRoutes = [
  '/api/owner',
  '/api/organiser',
  '/api/gatekeeper/scan',
  '/api/events',
  '/api/bookings',
  '/api/auditoriums',
  '/api/owner/organiser'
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
  const cookieStore = cookies();
  let authHeader = "";
  const platform = request.headers.get('via');
  if (platform == "1") {
    authHeader = request.headers.get('authorization');
  } else {
    authHeader = cookieStore.get("auth_token")?.value;
  }



  console.log(authHeader);

  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.substring(7);
  }

  // Check for tokens in cookies (for web routes)
  // const authTokenCookie = request.cookies.get('auth_token');
  // const refreshTokenCookie = request.cookies.get('refresh_token');

  // Return refresh token if available (we can verify it later)
  return authHeader;
  // authTokenCookie?.value || refreshTokenCookie?.value || null;
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;


  // Skip middleware for static files and API routes that are public
  if (isPublicRoute(pathname)) {
    console.log("I am inside isPublicRoute");
    return NextResponse.next();
  }

  // Handle API route authentication
  if (isProtectedApiRoute(pathname)) {
    console.log("I am inside isProtectedApiRoute");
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
    console.log("I am inside extractTokenFromRequest");
    const token = extractTokenFromRequest(request);

    if (!token) {
      return NextResponse.json(
        { error: 'Authentication required', code: 'MISSING_TOKEN' },
        { status: 401 }
      );
    }
    const payload = await verify(token);
    const headers = new Headers(request.headers);
    headers.set("user-id", payload["id"]);
    headers.set("user-role", payload["role"]);


    console.log(payload);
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

    console.log("My Token" + token);

return NextResponse.rewrite(request.url, {
      request: { headers },
    });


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
        return NextResponse.redirect(new URL('/login', request.url));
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
