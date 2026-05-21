import { Router } from 'express';
import { AuthController, registerSchema, loginSchema } from '../controllers/authController';
import { validateRequest } from '../middlewares/validate';
import { authenticateJWT } from '../middlewares/auth';

const router = Router();

// Route: User Registration
router.post('/register', validateRequest(registerSchema), AuthController.register);

// Route: User Login
router.post('/login', validateRequest(loginSchema), AuthController.login);

// Route: Get Profile of Logged-in User
router.get('/me', authenticateJWT, AuthController.me);

export default router;
