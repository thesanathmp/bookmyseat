// Security configuration and best practices
export const SECURITY_CONFIG = {
  // JWT Configuration
  JWT: {
    SECRET_MIN_LENGTH: 32,
    ACCESS_TOKEN_EXPIRY: '2h',
    REFRESH_TOKEN_EXPIRY: '7d',
    GATEKEEPER_TOKEN_EXPIRY: '8h',
  },

  // Password Configuration
  PASSWORD: {
    MIN_LENGTH: 8,
    REQUIRE_UPPERCASE: true,
    REQUIRE_LOWERCASE: true,
    REQUIRE_NUMBERS: true,
    REQUIRE_SPECIAL_CHARS: true,
    BCRYPT_ROUNDS: 12,
  },

  // Rate Limiting Configuration
  RATE_LIMITING: {
    LOGIN_ATTEMPTS: 5,
    LOGIN_WINDOW_MS: 15 * 60 * 1000, // 15 minutes
    API_REQUESTS_PER_MINUTE: 100,
    API_WINDOW_MS: 60 * 1000, // 1 minute
  },

  // CORS Configuration
  CORS: {
    ALLOWED_ORIGINS: process.env.NODE_ENV === 'production' 
      ? ['https://yourdomain.com'] 
      : ['http://localhost:3001', 'http://localhost:3000'],
    ALLOWED_METHODS: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    ALLOWED_HEADERS: ['Content-Type', 'Authorization', 'X-Requested-With'],
    CREDENTIALS: true,
  },

  // Cookie Configuration
  COOKIES: {
    HTTP_ONLY: true,
    SECURE: process.env.NODE_ENV === 'production',
    SAME_SITE: 'strict' as const,
    MAX_AGE: 7 * 24 * 60 * 60 * 1000, // 7 days
  },

  // Input Validation
  VALIDATION: {
    MAX_STRING_LENGTH: 255,
    MAX_EMAIL_LENGTH: 254,
    MAX_USERNAME_LENGTH: 50,
    MAX_PASSWORD_LENGTH: 128,
    MAX_EVENT_NAME_LENGTH: 100,
    MAX_VENUE_LENGTH: 200,
  },

  // File Upload Security
  FILE_UPLOAD: {
    MAX_FILE_SIZE: 5 * 1024 * 1024, // 5MB
    ALLOWED_TYPES: ['image/jpeg', 'image/png', 'image/gif', 'application/pdf'],
    UPLOAD_DIR: './uploads',
    SCAN_FOR_VIRUSES: false, // Enable in production
  },

  // Database Security
  DATABASE: {
    CONNECTION_TIMEOUT: 30000,
    QUERY_TIMEOUT: 10000,
    MAX_CONNECTIONS: 10,
    SSL_REQUIRED: process.env.NODE_ENV === 'production',
  },

  // Logging Security
  LOGGING: {
    LOG_AUTH_ATTEMPTS: true,
    LOG_FAILED_REQUESTS: true,
    LOG_SENSITIVE_DATA: false,
    LOG_LEVEL: process.env.NODE_ENV === 'production' ? 'warn' : 'debug',
  },

  // Headers Security
  SECURITY_HEADERS: {
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'X-XSS-Protection': '1; mode=block',
    'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',
    'Content-Security-Policy': "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline';",
  },
};

// Security utility functions
export const SecurityUtils = {
  // Validate JWT secret strength
  validateJWTSecret(secret: string): boolean {
    return secret.length >= SECURITY_CONFIG.JWT.SECRET_MIN_LENGTH && 
           secret !== 'your-production-secret-key-change-this';
  },

  // Validate password strength
  validatePassword(password: string): { isValid: boolean; errors: string[] } {
    const errors: string[] = [];
    
    if (password.length < SECURITY_CONFIG.PASSWORD.MIN_LENGTH) {
      errors.push(`Password must be at least ${SECURITY_CONFIG.PASSWORD.MIN_LENGTH} characters long`);
    }
    
    if (SECURITY_CONFIG.PASSWORD.REQUIRE_UPPERCASE && !/[A-Z]/.test(password)) {
      errors.push('Password must contain at least one uppercase letter');
    }
    
    if (SECURITY_CONFIG.PASSWORD.REQUIRE_LOWERCASE && !/[a-z]/.test(password)) {
      errors.push('Password must contain at least one lowercase letter');
    }
    
    if (SECURITY_CONFIG.PASSWORD.REQUIRE_NUMBERS && !/\d/.test(password)) {
      errors.push('Password must contain at least one number');
    }
    
    if (SECURITY_CONFIG.PASSWORD.REQUIRE_SPECIAL_CHARS && !/[!@#$%^&*(),.?":{}|<>]/.test(password)) {
      errors.push('Password must contain at least one special character');
    }
    
    return {
      isValid: errors.length === 0,
      errors
    };
  },

  // Sanitize input
  sanitizeInput(input: string): string {
    return input
      .trim()
      .replace(/[<>]/g, '') // Remove potential HTML tags
      .substring(0, SECURITY_CONFIG.VALIDATION.MAX_STRING_LENGTH);
  },

  // Generate secure random string
  generateSecureRandom(length: number = 32): string {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    let result = '';
    const crypto = require('crypto');
    
    for (let i = 0; i < length; i++) {
      result += chars.charAt(crypto.randomInt(0, chars.length));
    }
    
    return result;
  },

  // Check if request is from allowed origin
  isAllowedOrigin(origin: string): boolean {
    return SECURITY_CONFIG.CORS.ALLOWED_ORIGINS.includes(origin);
  },

  // Get security headers
  getSecurityHeaders(): Record<string, string> {
    return SECURITY_CONFIG.SECURITY_HEADERS;
  }
};

// Environment validation
export function validateEnvironment(): { isValid: boolean; errors: string[] } {
  const errors: string[] = [];
  
  // Check JWT secret
  const jwtSecret = process.env.JWT_SECRET;
  if (!jwtSecret || !SecurityUtils.validateJWTSecret(jwtSecret)) {
    errors.push('JWT_SECRET must be set and at least 32 characters long');
  }
  
  // Check database URL
  if (!process.env.DATABASE_URL) {
    errors.push('DATABASE_URL must be set');
  }
  
  // Check Node environment
  if (!process.env.NODE_ENV) {
    errors.push('NODE_ENV must be set');
  }
  
  return {
    isValid: errors.length === 0,
    errors
  };
}

