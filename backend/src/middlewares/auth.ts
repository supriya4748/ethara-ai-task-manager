import { Request, Response, NextFunction } from 'express';
import { verifyToken, TokenPayload } from '../utils/jwt';

// Directly extend the Express Request interface
export interface RequestWithUser extends Request {
  user?: TokenPayload;
}

/**
 * Middleware that authenticates incoming requests by verifying the JWT Bearer token
 * provided in the Authorization header.
 */
export const authenticateJWT = (
  req: RequestWithUser,
  res: Response,
  next: NextFunction
): void => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({
      status: 'error',
      statusCode: 401,
      message: 'Access denied. No authorization token provided.',
    });
    return;
  }

  const token = authHeader.split(' ')[1];
  const decoded = verifyToken(token);

  if (!decoded) {
    res.status(401).json({
      status: 'error',
      statusCode: 401,
      message: 'Invalid or expired authorization token.',
    });
    return;
  }

  // Attach decoded user information to the request context
  req.user = decoded;
  next();
};

/**
 * Middleware that restricts route access to specific roles (e.g. ADMIN or MEMBER).
 * Must be mounted after `authenticateJWT`.
 * @param roles The roles permitted to access this resource
 */
export const authorizeRoles = (...roles: Array<'ADMIN' | 'MEMBER'>) => {
  return (req: RequestWithUser, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({
        status: 'error',
        statusCode: 401,
        message: 'Authentication required before authorization checks.',
      });
      return;
    }

    if (!roles.includes(req.user.role)) {
      res.status(403).json({
        status: 'error',
        statusCode: 403,
        message: `Forbidden. Access restricted to roles: [${roles.join(', ')}]`,
      });
      return;
    }

    next();
  };
};
