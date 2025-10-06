
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { comparePass, signToken } from '@/lib/auth';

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
    
    
    const user = await prisma.user.findUnique({ where: { email } });
    
    if (!user || user.role !== 'OWNER' || !comparePass(password, user.password)) {
      return NextResponse.json(
        { error: 'Invalid credentials', code: 'INVALID_CREDENTIALS' },
        { status: 401 }
      );
    }
    
    // Generate tokens
    const tokenPayload = { id: String(user.id), role: 'OWNER' as const };
    const accessToken = signToken(tokenPayload);
    
    
    // Set secure httpOnly cookies
    const response = NextResponse.json({ 
      success: true,
      token: accessToken,
      
      user:  {
        "id": user.id,
        "email": user.email,
        "name": user.name,
        "role": user.role,
        "status": user.status,
        "mobile":user.mobile,
        "orgId": user.orgId,
        "createdAt": user.createdAt
    }
    });
    
   
    
    return response;
    
  } catch (error) {
    return NextResponse.json(
      { error: 'Internal server error', code: 'INTERNAL_ERROR' },
      { status: 500 }
    );
  }
}
