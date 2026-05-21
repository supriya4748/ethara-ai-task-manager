import { prisma } from '../config/db';
import { TaskStatus, TaskPriority, Role } from '@prisma/client';

export interface UserMetric {
  id: string;
  name: string;
  email: string;
  role: Role;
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
  taskStatusDistribution: Record<TaskStatus, number>;
  taskPriorityDistribution: Record<TaskPriority, number>;
  userTaskMetrics: UserMetric[];
  recentTasks: any[];
}

export class DashboardService {
  /**
   * Generates analytical dashboard statistics.
   * ADMIN gets complete visibility, while MEMBER is scoped strictly to projects they belong to.
   */
  static async getDashboardStats(userId: string, role: Role): Promise<DashboardStatsPayload> {
    // 1. Identify valid project scopes
    let projectIds: string[] = [];

    if (role === Role.ADMIN) {
      const allProjects = await prisma.project.findMany({
        select: { id: true },
      });
      projectIds = allProjects.map((p) => p.id);
    } else {
      const scopedProjects = await prisma.project.findMany({
        where: {
          OR: [
            { ownerId: userId },
            {
              members: {
                some: { userId },
              },
            },
          ],
        },
        select: { id: true },
      });
      projectIds = scopedProjects.map((p) => p.id);
    }

    // 2. Perform aggregate counting
    const totalProjects = projectIds.length;

    const totalTasks = await prisma.task.count({
      where: { projectId: { in: projectIds } },
    });

    const completedTasks = await prisma.task.count({
      where: {
        projectId: { in: projectIds },
        status: TaskStatus.DONE,
      },
    });

    const pendingTasks = totalTasks - completedTasks;

    const overdueTasks = await prisma.task.count({
      where: {
        projectId: { in: projectIds },
        status: { not: TaskStatus.DONE },
        dueDate: { lt: new Date() },
      },
    });

    // 3. Status categories distribution mapping
    const statusCounts = await prisma.task.groupBy({
      by: ['status'],
      where: { projectId: { in: projectIds } },
      _count: true,
    });

    const taskStatusDistribution: Record<TaskStatus, number> = {
      TODO: 0,
      IN_PROGRESS: 0,
      IN_REVIEW: 0,
      DONE: 0,
    };
    statusCounts.forEach((c) => {
      taskStatusDistribution[c.status] = c._count;
    });

    // 4. Priority categories distribution mapping
    const priorityCounts = await prisma.task.groupBy({
      by: ['priority'],
      where: { projectId: { in: projectIds } },
      _count: true,
    });

    const taskPriorityDistribution: Record<TaskPriority, number> = {
      LOW: 0,
      MEDIUM: 0,
      HIGH: 0,
    };
    priorityCounts.forEach((c) => {
      taskPriorityDistribution[c.priority] = c._count;
    });

    // 5. Workload roster per-user metrics
    let userTaskMetrics: UserMetric[] = [];

    if (role === Role.ADMIN) {
      // Global user lists for admins
      const allUsers = await prisma.user.findMany({
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          assignedTasks: {
            select: {
              status: true,
              dueDate: true,
            },
          },
        },
      });

      userTaskMetrics = allUsers.map((u) => {
        const total = u.assignedTasks.length;
        const completed = u.assignedTasks.filter((t) => t.status === TaskStatus.DONE).length;
        const pending = total - completed;
        const overdue = u.assignedTasks.filter(
          (t) => t.status !== TaskStatus.DONE && new Date(t.dueDate) < new Date()
        ).length;

        return {
          id: u.id,
          name: u.name,
          email: u.email,
          role: u.role,
          tasksCount: total,
          completedCount: completed,
          pendingCount: pending,
          overdueCount: overdue,
        };
      });
    } else {
      // Scoped workload metrics for standard members (only showing shared project participants)
      const projectMembers = await prisma.projectMember.findMany({
        where: { projectId: { in: projectIds } },
        select: {
          user: {
            select: {
              id: true,
              name: true,
              email: true,
              role: true,
              assignedTasks: {
                where: { projectId: { in: projectIds } }, // Scoped task counts in shared projects
                select: {
                  status: true,
                  dueDate: true,
                },
              },
            },
          },
        },
      });

      const projectOwners = await prisma.project.findMany({
        where: { id: { in: projectIds } },
        select: {
          owner: {
            select: {
              id: true,
              name: true,
              email: true,
              role: true,
              assignedTasks: {
                where: { projectId: { in: projectIds } },
                select: {
                  status: true,
                  dueDate: true,
                },
              },
            },
          },
        },
      });

      const uniqueUsersMap = new Map<string, any>();
      projectMembers.forEach((pm) => {
        if (pm.user) {
          uniqueUsersMap.set(pm.user.id, pm.user);
        }
      });
      projectOwners.forEach((po) => {
        if (po.owner) {
          uniqueUsersMap.set(po.owner.id, po.owner);
        }
      });

      userTaskMetrics = Array.from(uniqueUsersMap.values()).map((u) => {
        const total = u.assignedTasks.length;
        const completed = u.assignedTasks.filter((t: any) => t.status === TaskStatus.DONE).length;
        const pending = total - completed;
        const overdue = u.assignedTasks.filter(
          (t: any) => t.status !== TaskStatus.DONE && new Date(t.dueDate) < new Date()
        ).length;

        return {
          id: u.id,
          name: u.name,
          email: u.email,
          role: u.role,
          tasksCount: total,
          completedCount: completed,
          pendingCount: pending,
          overdueCount: overdue,
        };
      });
    }

    // Sort users by total assigned tasks desc, then by name asc
    userTaskMetrics.sort((a, b) => b.tasksCount - a.tasksCount || a.name.localeCompare(b.name));

    // 6. Chronological feed of recent tasks
    const recentTasks = await prisma.task.findMany({
      where: { projectId: { in: projectIds } },
      take: 5,
      orderBy: { updatedAt: 'desc' },
      include: {
        assignedTo: { select: { id: true, name: true } },
        project: { select: { id: true, name: true } },
      },
    });

    return {
      totalProjects,
      totalTasks,
      completedTasks,
      pendingTasks,
      overdueTasks,
      taskStatusDistribution,
      taskPriorityDistribution,
      userTaskMetrics,
      recentTasks,
    };
  }
}
