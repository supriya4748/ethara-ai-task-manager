import { Response, NextFunction } from 'express';
import { z } from 'zod';
import { AuthService } from '../services/authService';
import { RequestWithUser } from '../middlewares/auth';

// Zod schema validation definition for User Registration inputs
export const registerSchema = z.object({
  body: z.object({
    name: z.string({ required_error: 'Name is required' }).min(2, 'Name must be at least 2 characters'),
    email: z.string({ required_error: 'Email is required' }).email('Please provide a valid email address'),
    password: z.string({ required_error: 'Password is required' }).min(6, 'Password must be at least 6 characters'),
    role: z.enum(['ADMIN', 'MEMBER']).optional(),
  }),
});

// Zod schema validation definition for Login inputs
export const loginSchema = z.object({
  body: z.object({
    email: z.string({ required_error: 'Email is required' }).email('Please provide a valid email address'),
    password: z.string({ required_error: 'Password is required' }).min(1, 'Password is required'),
  }),
});

export class AuthController {
  /**
   * Action handler processing User Registrations.
   */
  static async register(req: RequestWithUser, res: Response, next: NextFunction): Promise<void> {
    try {
      const newUser = await AuthService.register(req.body);
      res.status(201).json({
        status: 'success',
        message: 'User registered successfully!',
        data: newUser,
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Action handler processing User Logins.
   */
  static async login(req: RequestWithUser, res: Response, next: NextFunction): Promise<void> {
    try {
      const { email, password } = req.body;
      const result = await AuthService.login(email, password);
      res.status(200).json({
        status: 'success',
        message: 'Login successful!',
        data: result,
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Action handler retrieving the current logged-in User's Profile context.
   */
  static async me(req: RequestWithUser, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        res.status(401).json({
          status: 'error',
          statusCode: 401,
          message: 'Unauthorized access.',
        });
        return;
      }
      
      const userProfile = await AuthService.getUserProfile(req.user.id);
      res.status(200).json({
        status: 'success',
        data: userProfile,
      });
    } catch (error) {
      next(error);
    }
  }
}
