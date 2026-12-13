import { verifyToken } from '../lib/jwt.js';
import { prisma } from '../lib/prisma.js';
import { AppError } from '../utils/AppError.js';
import { serializeUser } from '../utils/serialize.js';

export async function authenticate(req, _res, next) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    return next(new AppError(401, 'UNAUTHORIZED', 'Authentication required'));
  }

  const token = header.slice(7).trim();
  if (!token) {
    return next(new AppError(401, 'UNAUTHORIZED', 'Authentication required'));
  }

  let payload;
  try {
    payload = verifyToken(token);
  } catch {
    return next(new AppError(401, 'UNAUTHORIZED', 'Invalid or expired token'));
  }

  if (!payload?.sub) {
    return next(new AppError(401, 'UNAUTHORIZED', 'Invalid token payload'));
  }

  const user = await prisma.user.findUnique({
    where: { id: payload.sub },
  });

  if (!user) {
    return next(new AppError(401, 'UNAUTHORIZED', 'Invalid token user'));
  }

  req.user = serializeUser(user);
  return next();
}

