import { Response, NextFunction } from 'express';
import { DashboardService } from '../services/dashboardService';
import { RequestWithUser } from '../middlewares/auth';

export class DashboardController {
  /**
   * Controller to fetch scoped dashboard analytics metrics.
   */
  static async getStats(req: RequestWithUser, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = req.user?.id;
      const role = req.user?.role;

      if (!userId || !role) {
        res.status(401).json({
          status: 'error',
          message: 'Unauthorized. User session expired or missing.',
        });
        return;
      }

      const stats = await DashboardService.getDashboardStats(userId, role);

      res.status(200).json({
        status: 'success',
        data: stats,
      });
    } catch (error) {
      next(error);
    }
  }
}
