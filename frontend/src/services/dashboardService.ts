import { api } from './api';

export interface UserMetric {
  id: string;
  name: string;
  email: string;
  role: 'ADMIN' | 'MEMBER';
  tasksCount: number;
  completedCount: number;
  pendingCount: number;
  overdueCount: number;
}

export interface DashboardStatsPayload {
  totalProjects: number;
  totalTasks: number;
  completedTasks: number;
  pendingTasks: number;
  overdueTasks: number;
  taskStatusDistribution: Record<'TODO' | 'IN_PROGRESS' | 'IN_REVIEW' | 'DONE', number>;
  taskPriorityDistribution: Record<'LOW' | 'MEDIUM' | 'HIGH', number>;
  userTaskMetrics: UserMetric[];
  recentTasks: any[];
}

export const dashboardService = {
  /**
   * Retrieves analytical dashboard statistics.
   */
  getDashboardStats: async (): Promise<DashboardStatsPayload> => {
    const response = await api.get('/dashboard/stats');
    return response.data.data;
  },
};
