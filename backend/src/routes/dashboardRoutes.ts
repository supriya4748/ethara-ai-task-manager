import { Router } from 'express';
import { DashboardController } from '../controllers/dashboardController';
import { authenticateJWT } from '../middlewares/auth';

const router = Router();

// Secure all dashboard endpoints behind JWT authentication guards
router.use(authenticateJWT);

// Route: Get dashboard metrics data
router.get('/stats', DashboardController.getStats);

export default router;
