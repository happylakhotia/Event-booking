import { AppError } from '../utils/AppError.js';

export function requireAdmin(req, _res, next) {
  if (!req.user || req.user.role !== 'ADMIN') {
    return next(new AppError(403, 'FORBIDDEN', 'Admin privileges required'));
  }
  return next();
}

