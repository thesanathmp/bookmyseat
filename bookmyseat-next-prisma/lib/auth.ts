
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';

export function signToken(payload:any) {
  return jwt.sign(payload, process.env.JWT_SECRET || 'secret', { expiresIn: '2d' });
}
export function verifyToken(token:string) {
  try { return jwt.verify(token, process.env.JWT_SECRET || 'secret'); } catch { return null; }
}
export function hashPass(p:string) { return bcrypt.hashSync(p, 8); }
export function comparePass(p:string, hash:string) { return bcrypt.compareSync(p, hash); }
