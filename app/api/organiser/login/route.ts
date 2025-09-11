
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { comparePass, signToken, signRefreshToken, checkRateLimit } from '@/lib/auth';

export async function POST(req: Request) {
  try {
    const { email, password } = await req.json();
    
    // Input validation
    if (!email || !password) {
      return NextResponse.json(
        { error: 'Email and password are required', code: 'MISSING_CREDENTIALS' },
        { status: 400 }
      );
    }
    
    // Rate limiting
    const clientIP = req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip') || 'unknown';
    if (!checkRateLimit(`organiser_login_${clientIP}`, 5, 15 * 60 * 1000)) {
      return NextResponse.json(
        { error: 'Too many login attempts. Please try again later.', code: 'RATE_LIMITED' },
        { status: 429 }
      );
    }
    
    const user = await prisma.user.findUnique({ where: { email } });
    
    if (!user || user.role !== 'ORGANISER' || user.status !== 'ACTIVE' || !comparePass(password, user.password)) {
      return NextResponse.json(
        { error: 'Invalid credentials or account not active', code: 'INVALID_CREDENTIALS' },
        { status: 401 }
      );
    }
    
    // Generate tokens
    const tokenPayload = { id: String(user.id), role: 'ORGANISER' as const, orgId: String(user.orgId || '') };
    const accessToken = signToken(tokenPayload);
    const refreshToken = signRefreshToken(tokenPayload);
    
    // Set secure httpOnly cookies
    const response = NextResponse.json({ 
      success: true,
      token: accessToken,
      refreshToken,
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
        orgId: user.orgId
      }
    });
    
    // Set refresh token as httpOnly cookie
    response.cookies.set('refresh_token', refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 7 * 24 * 60 * 60 * 1000 // 7 days
    });
    
    return response;
    
  } catch (error) {
    return NextResponse.json(
      { error: 'Internal server error', code: 'INTERNAL_ERROR' },
      { status: 500 }
    );
  }
}
