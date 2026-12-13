import { verifyToken } from '../lib/jwt.js';
import { prisma } from '../lib/prisma.js';
import { cache } from '../lib/redis.js';
import { AppError } from '../utils/AppError.js';
import { serializeUser } from '../utils/serialize.js';

const USER_CACHE_TTL_SECONDS = 300;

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

  const cacheKey = `auth:user:${payload.sub}`;
  const cachedUser = await cache.get(cacheKey);
  if (cachedUser) {
    req.user = cachedUser;
    return next();
  }

  const user = await prisma.user.findUnique({
    where: { id: payload.sub },
  });

  if (!user) {
    return next(new AppError(401, 'UNAUTHORIZED', 'Invalid token user'));
  }

  const serialized = serializeUser(user);
  await cache.set(cacheKey, serialized, USER_CACHE_TTL_SECONDS);

  req.user = serialized;
  return next();
}
