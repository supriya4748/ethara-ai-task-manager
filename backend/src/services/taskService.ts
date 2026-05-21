import { prisma } from '../config/db';
import { TaskStatus, TaskPriority } from '@prisma/client';

export interface CreateTaskInput {
  title: string;
  description?: string;
  status?: TaskStatus;
  priority?: TaskPriority;
  dueDate: string | Date;
  projectId: string;
  assignedToId?: string;
}

export interface UpdateTaskInput {
  title?: string;
  description?: string;
  status?: TaskStatus;
  priority?: TaskPriority;
  dueDate?: string | Date;
  assignedToId?: string | null;
}

export interface TaskFilters {
  projectId?: string;
  status?: TaskStatus;
  priority?: TaskPriority;
  assignedToId?: string;
  overdue?: boolean;
}

export class TaskService {
  /**
   * Creates a new task.
   */
  static async createTask(data: CreateTaskInput, userId: string, role: 'ADMIN' | 'MEMBER') {
    const project = await prisma.project.findUnique({
      where: { id: data.projectId },
      include: { members: true },
    });

    if (!project) {
      const error: any = new Error('Project not found.');
      error.statusCode = 404;
      throw error;
    }

    // Role check: MEMBER must belong to the project
    if (role !== 'ADMIN') {
      const isMember = project.members.some((m) => m.userId === userId);
      const isOwner = project.ownerId === userId;
      if (!isMember && !isOwner) {
        const error: any = new Error('Access denied. You do not belong to this project.');
        error.statusCode = 403;
        throw error;
      }
    }

    // Assignee check: Assignee must be a member of the project roster (or owner)
    if (data.assignedToId) {
      const assigneeMember = project.members.some((m) => m.userId === data.assignedToId);
      const assigneeOwner = project.ownerId === data.assignedToId;
      if (!assigneeMember && !assigneeOwner) {
        const error: any = new Error('Assignee must be a member of the project.');
        error.statusCode = 400;
        throw error;
      }
    }

    return prisma.task.create({
      data: {
        title: data.title.trim(),
        description: data.description?.trim(),
        status: data.status || TaskStatus.TODO,
        priority: data.priority || TaskPriority.MEDIUM,
        dueDate: new Date(data.dueDate),
        projectId: data.projectId,
        assignedToId: data.assignedToId || null,
        createdById: userId,
      },
      include: {
        assignedTo: { select: { id: true, name: true, email: true, role: true } },
        createdBy: { select: { id: true, name: true, email: true, role: true } },
        project: { select: { id: true, name: true } },
      },
    });
  }

  /**
   * Retrieves a list of tasks.
   * Admins can view all, Members see only tasks in projects they belong to.
   */
  static async getTasks(userId: string, role: 'ADMIN' | 'MEMBER', filters: TaskFilters) {
    // Access control base scoping
    const projectAccess =
      role === 'ADMIN'
        ? {}
        : {
            project: {
              OR: [
                { ownerId: userId },
                {
                  members: {
                    some: { userId },
                  },
                },
              ],
            },
          };

    // Filters construction
    const whereClause: any = {
      ...projectAccess,
    };

    if (filters.projectId) {
      whereClause.projectId = filters.projectId;
    }

    if (filters.status) {
      whereClause.status = filters.status;
    }

    if (filters.priority) {
      whereClause.priority = filters.priority;
    }

    if (filters.assignedToId) {
      whereClause.assignedToId = filters.assignedToId;
    }

    // Overdue indicator: dueDate in the past and status is NOT DONE
    if (filters.overdue === true) {
      whereClause.status = { not: TaskStatus.DONE };
      whereClause.dueDate = { lt: new Date() };
    }

    return prisma.task.findMany({
      where: whereClause,
      include: {
        assignedTo: { select: { id: true, name: true, email: true, role: true } },
        createdBy: { select: { id: true, name: true, email: true, role: true } },
        project: { select: { id: true, name: true, ownerId: true } },
      },
      orderBy: [{ dueDate: 'asc' }, { createdAt: 'desc' }],
    });
  }

  /**
   * Fetches a specific task.
   */
  static async getTaskById(taskId: string, userId: string, role: 'ADMIN' | 'MEMBER') {
    const task = await prisma.task.findUnique({
      where: { id: taskId },
      include: {
        assignedTo: { select: { id: true, name: true, email: true, role: true } },
        createdBy: { select: { id: true, name: true, email: true, role: true } },
        project: {
          select: {
            id: true,
            name: true,
            ownerId: true,
            members: true,
          },
        },
      },
    });

    if (!task) {
      const error: any = new Error('Task not found.');
      error.statusCode = 404;
      throw error;
    }

    // Access check: Members must belong to the project
    if (role !== 'ADMIN') {
      const isMember = task.project.members.some((m) => m.userId === userId);
      const isOwner = task.project.ownerId === userId;
      if (!isMember && !isOwner) {
        const error: any = new Error('Access denied. You do not belong to this project.');
        error.statusCode = 403;
        throw error;
      }
    }

    return task;
  }

  /**
   * Updates an existing task.
   */
  static async updateTask(taskId: string, data: UpdateTaskInput, userId: string, role: 'ADMIN' | 'MEMBER') {
    const task = await prisma.task.findUnique({
      where: { id: taskId },
      include: {
        project: {
          select: {
            id: true,
            ownerId: true,
            members: true,
          },
        },
      },
    });

    if (!task) {
      const error: any = new Error('Task not found.');
      error.statusCode = 404;
      throw error;
    }

    // Role checks
    if (role !== 'ADMIN') {
      // 1. Must belong to the project
      const isMember = task.project.members.some((m) => m.userId === userId);
      const isOwner = task.project.ownerId === userId;
      if (!isMember && !isOwner) {
        const error: any = new Error('Access denied. You do not belong to this project.');
        error.statusCode = 403;
        throw error;
      }

      // 2. Can only transition status, and only for tasks they created or are assigned to
      const isCreatorOrAssignee = task.createdById === userId || task.assignedToId === userId;
      if (!isCreatorOrAssignee) {
        const error: any = new Error('Access denied. You can only update tasks assigned to or created by you.');
        error.statusCode = 403;
        throw error;
      }

      // 3. Reject other edits for members
      const hasOtherEdits =
        data.title !== undefined ||
        data.description !== undefined ||
        data.priority !== undefined ||
        data.dueDate !== undefined ||
        data.assignedToId !== undefined;
      if (hasOtherEdits) {
        const error: any = new Error('Access denied. Collaborators are only permitted to update task status.');
        error.statusCode = 403;
        throw error;
      }
    }

    // Assignee validation for updates
    if (data.assignedToId) {
      const projectWithRoster = await prisma.project.findUnique({
        where: { id: task.projectId },
        include: { members: true },
      });
      if (projectWithRoster) {
        const assigneeMember = projectWithRoster.members.some((m) => m.userId === data.assignedToId);
        const assigneeOwner = projectWithRoster.ownerId === data.assignedToId;
        if (!assigneeMember && !assigneeOwner) {
          const error: any = new Error('Assignee must be a member of the project.');
          error.statusCode = 400;
          throw error;
        }
      }
    }

    // Prepare update parameters
    const updateData: any = {};
    if (data.status !== undefined) updateData.status = data.status;

    if (role === 'ADMIN') {
      if (data.title !== undefined) updateData.title = data.title.trim();
      if (data.description !== undefined) updateData.description = data.description?.trim() || null;
      if (data.priority !== undefined) updateData.priority = data.priority;
      if (data.dueDate !== undefined) updateData.dueDate = new Date(data.dueDate);
      if (data.assignedToId !== undefined) updateData.assignedToId = data.assignedToId;
    }

    return prisma.task.update({
      where: { id: taskId },
      data: updateData,
      include: {
        assignedTo: { select: { id: true, name: true, email: true, role: true } },
        createdBy: { select: { id: true, name: true, email: true, role: true } },
        project: { select: { id: true, name: true } },
      },
    });
  }

  /**
   * Deletes a task.
   */
  static async deleteTask(taskId: string, userId: string, role: 'ADMIN' | 'MEMBER') {
    if (role !== 'ADMIN') {
      const error: any = new Error('Access denied. Only administrators can delete tasks.');
      error.statusCode = 403;
      throw error;
    }

    const task = await prisma.task.findUnique({ where: { id: taskId } });
    if (!task) {
      const error: any = new Error('Task not found.');
      error.statusCode = 404;
      throw error;
    }

    await prisma.task.delete({ where: { id: taskId } });
    return { taskId, message: 'Task deleted successfully.' };
  }
}
