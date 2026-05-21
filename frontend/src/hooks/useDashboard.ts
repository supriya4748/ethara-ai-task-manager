import { useQuery } from '@tanstack/react-query';
import { dashboardService } from '../services/dashboardService';

/**
 * Hook to retrieve live metrics and analytical distributions for the dashboard.
 */
export const useDashboardQuery = () => {
  return useQuery({
    queryKey: ['dashboard-stats'],
    queryFn: dashboardService.getDashboardStats,
    refetchOnWindowFocus: true,
    staleTime: 10000, // 10 seconds stale caching
  });
};
