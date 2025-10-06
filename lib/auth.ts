
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';

// Types for JWT payloads
export interface JWTPayload {
  id: string;
  role: 'OWNER' | 'ORGANISER' | 'GATEKEEPER';
  orgId?: string;
  eventId?: string;
  username?: string;
  iat?: number;
  exp?: number;
}

// export interface AuthUser {
//   id: string;
//   role: 'OWNER' | 'ORGANISER' | 'GATEKEEPER';
//   orgId?: string;
//   eventId?: string;
//   username?: string;
// }

// Centralized JWT configuration
const JWT_CONFIG = {
  secret: process.env.JWT_SECRET || 'your-production-secret-key-change-this',
  expiresIn: {        
    access: '2h',    // Short-lived access tokens
    refresh: '7d',   // Longer-lived refresh tokens
    gatekeeper: '8h' // Gatekeeper tokens (work shift duration)
  }
};

// Validate JWT secret strength
// if (JWT_CONFIG.secret === 'your-production-secret-key-change-this') {
//   // Warning: Using default JWT secret. Please set JWT_SECRET environment variable for production!
// }

export function signToken(payload: Omit<JWTPayload, 'iat' | 'exp'>, expiresIn: string = JWT_CONFIG.expiresIn.access): string {
  // Casts added to satisfy jsonwebtoken v9 TypeScript signatures
  return (jwt as any).sign(payload as any, JWT_CONFIG.secret as any, { expiresIn } as any) as string;
}

// export function signRefreshToken(payload: Omit<JWTPayload, 'iat' | 'exp'>): string {
//   return (jwt as any).sign(payload as any, JWT_CONFIG.secret as any, { expiresIn: JWT_CONFIG.expiresIn.refresh } as any) as string;
// }

// export function verifyToken(token: string): JWTPayload | null {
//   try {
//     return jwt.verify(token, JWT_CONFIG.secret) as JWTPayload;
//   } catch (error) {
//     // Token verification failed
//     return null;
//   }
// }

// export function verifyRefreshToken(token: string): JWTPayload | null {
//   try {
//     return jwt.verify(token, JWT_CONFIG.secret) as JWTPayload;
//   } catch (error) {
//     // Refresh token verification failed
//     return null;
//   }
// }

export function hashPass(password: string): string {
  return bcrypt.hashSync(password, 12); // Increased salt rounds for better security
}

export function comparePass(password: string, hash: string): boolean {
  return bcrypt.compareSync(password, hash);
}

// Utility function to extract user info from token
// export function getUserFromToken(token: string): AuthUser | null {
//   const payload = verifyToken(token);
//   if (!payload) return null;
  
//   return {
//     id: payload.id,
//     role: payload.role,
//     orgId: payload.orgId,
//     eventId: payload.eventId,
//     username: payload.username
//   };
// }

// Rate limiting helper (simple in-memory implementation)
// const rateLimitMap = new Map<string, { count: number; resetTime: number }>();

// export function checkRateLimit(identifier: string, maxAttempts: number = 5, windowMs: number = 15 * 60 * 1000): boolean {
//   const now = Date.now();
//   const key = identifier;
//   const current = rateLimitMap.get(key);
  
//   if (!current || now > current.resetTime) {
//     rateLimitMap.set(key, { count: 1, resetTime: now + windowMs });
//     return true;
//   }
  
//   if (current.count >= maxAttempts) {
//     return false;
//   }
  
//   current.count++;
//   return true;
// }
