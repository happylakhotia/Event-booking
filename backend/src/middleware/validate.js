import { AppError } from '../utils/AppError.js';

function formatIssues(issues) {
  return issues.map((issue) => ({
    path: issue.path.join('.'),
    message: issue.message,
  }));
}

export function validate(schemas) {
  return (req, res, next) => {
    const details = [];

    if (schemas.params) {
      const parsed = schemas.params.safeParse(req.params);
      if (!parsed.success) {
        details.push(...formatIssues(parsed.error.issues));
      } else {
        res.locals.params = parsed.data;
      }
    }

    if (schemas.query) {
      const parsed = schemas.query.safeParse(req.query);
      if (!parsed.success) {
        details.push(...formatIssues(parsed.error.issues));
      } else {
        res.locals.query = parsed.data;
      }
    }

    if (schemas.body) {
      const parsed = schemas.body.safeParse(req.body ?? {});
      if (!parsed.success) {
        details.push(...formatIssues(parsed.error.issues));
      } else {
        res.locals.body = parsed.data;
      }
    }

    if (details.length > 0) {
      return next(new AppError(400, 'VALIDATION_ERROR', 'Validation failed', details));
    }

    return next();
  };
}

