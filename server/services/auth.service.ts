import crypto from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import { ROLE_PERMISSIONS, UserRole, type User } from '../../shared/types.ts';

const JWT_SECRET = process.env.JWT_SECRET || 'akkedha-dev-jwt-secret-change-in-production';
const JWT_REFRESH_SECRET =
  process.env.JWT_REFRESH_SECRET || 'akkedha-dev-refresh-secret-change-in-production';

export interface JwtPayload {
  sub: string;
  merchantId: string;
  email: string;
  role: UserRole;
  type: 'access' | 'refresh';
  iat: number;
  exp: number;
}

export interface AuthenticatedRequest extends Request {
  auth?: JwtPayload;
}

export function hashPassword(password: string, existingSalt?: string): { hash: string; salt: string } {
  const salt = existingSalt || crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return { hash: derived, salt };
}

export function verifyPassword(password: string, storedHash: string, salt: string): boolean {
  const derived = crypto.scryptSync(password, salt, 64);
  const storedBuf = Buffer.from(storedHash, 'hex');
  if (derived.length !== storedBuf.length) {
    return false;
  }
  return crypto.timingSafeEqual(derived, storedBuf);
}

function base64UrlEncode(input: Buffer | string): string {
  return Buffer.from(input)
    .toString('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');
}

function base64UrlDecode(input: string): string {
  const padded = input + '='.repeat((4 - (input.length % 4)) % 4);
  return Buffer.from(padded.replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8');
}

export function signToken(
  payload: Omit<JwtPayload, 'iat' | 'exp'>,
  expiresInSeconds: number,
  isRefresh = false,
): string {
  const now = Math.floor(Date.now() / 1000);
  const fullPayload: JwtPayload = {
    ...payload,
    iat: now,
    exp: now + expiresInSeconds,
  };
  const header = base64UrlEncode(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const body = base64UrlEncode(JSON.stringify(fullPayload));
  const secret = isRefresh ? JWT_REFRESH_SECRET : JWT_SECRET;
  const sig = base64UrlEncode(crypto.createHmac('sha256', secret).update(`${header}.${body}`).digest());
  return `${header}.${body}.${sig}`;
}

export function verifyToken(token: string, isRefresh = false): JwtPayload | null {
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [header, body, sig] = parts;
  const secret = isRefresh ? JWT_REFRESH_SECRET : JWT_SECRET;
  const expectedSig = base64UrlEncode(
    crypto.createHmac('sha256', secret).update(`${header}.${body}`).digest(),
  );
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    const parsed = JSON.parse(base64UrlDecode(body)) as JwtPayload;
    const now = Math.floor(Date.now() / 1000);
    if (parsed.exp < now) return null;
    if (isRefresh && parsed.type !== 'refresh') return null;
    if (!isRefresh && parsed.type !== 'access') return null;
    return parsed;
  } catch {
    return null;
  }
}

export function issueTokens(user: User): { accessToken: string; refreshToken: string } {
  const base = {
    sub: user.id,
    merchantId: user.merchantId,
    email: user.email,
    role: user.role,
  };
  return {
    accessToken: signToken({ ...base, type: 'access' }, 60 * 60 * 12, false),
    refreshToken: signToken({ ...base, type: 'refresh' }, 60 * 60 * 24 * 7, true),
  };
}

export function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'يرجى تسجيل الدخول للمتابعة' });
    return;
  }
  const token = authHeader.slice('Bearer '.length).trim();
  const payload = verifyToken(token, false);
  if (!payload) {
    res.status(401).json({ error: 'انتهت صلاحية الجلسة، يرجى إعادة تسجيل الدخول' });
    return;
  }
  req.auth = payload;
  next();
}

export function requirePermission(
  permissionKey: keyof (typeof ROLE_PERMISSIONS)[UserRole],
) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    if (!req.auth) {
      res.status(401).json({ error: 'غير مصرح' });
      return;
    }
    const matrix = ROLE_PERMISSIONS[req.auth.role];
    if (!matrix || !matrix[permissionKey]) {
      res.status(403).json({
        error: 'ليس لديك الصلاحية الكافية لتنفيذ هذا الإجراء',
      });
      return;
    }
    next();
  };
}
