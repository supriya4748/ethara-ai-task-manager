import { Response, NextFunction } from 'express';
import { z } from 'zod';
import { TaskStatus, TaskPriority } from '@prisma/client';
import { TaskService } from '../services/taskService';
import { RequestWithUser } from '../middlewares/auth';

// Zod schema for task creation
export const createTaskSchema = z.object({
  body: z.object({
    title: z.string({ required_error: 'Task title is required.' }).min(2, 'Task title must be at least 2 characters.'),
    description: z.string().optional(),
    status: z.nativeEnum(TaskStatus).optional(),
    priority: z.nativeEnum(TaskPriority).optional(),
    dueDate: z.string({ required_error: 'Due date is required.' }).refine((val) => !isNaN(Date.parse(val)), {
      message: 'Due date must be a valid date/time string.',
    }),
    projectId: z.string({ required_error: 'Project ID is required.' }).uuid('Invalid project ID format.'),
    assignedToId: z.string().uuid('Invalid assignee ID format.').optional().nullable(),
  }),
});

// Zod schema for full detail edits (Admin only)
export const updateTaskSchema = z.object({
  params: z.object({
    id: z.string().uuid('Invalid task ID format.'),
  }),
  body: z.object({
    title: z.string().min(2, 'Task title must be at least 2 characters.').optional(),
    description: z.string().optional(),
    status: z.nativeEnum(TaskStatus).optional(),
    priority: z.nativeEnum(TaskPriority).optional(),
    dueDate: z.string().refine((val) => !isNaN(Date.parse(val)), {
      message: 'Due date must be a valid date/time string.',
    }).optional(),
    assignedToId: z.string().uuid('Invalid assignee ID format.').optional().nullable(),
  }),
});

// Zod schema for quick status transitions (Kanban card movements)
export const updateTaskStatusSchema = z.object({
  params: z.object({
    id: z.string().uuid('Invalid task ID format.'),
  }),
  body: z.object({
    status: z.nativeEnum(TaskStatus, { required_error: 'Task status is required.' }),
  }),
});

// Zod schema for query filtering
export const queryTasksSchema = z.object({
  query: z.object({
    projectId: z.string().uuid('Invalid project ID format.').optional(),
    status: z.nativeEnum(TaskStatus).optional(),
    priority: z.nativeEnum(TaskPriority).optional(),
    assignedToId: z.string().uuid('Invalid assignee ID format.').optional(),
    overdue: z.enum(['true', 'false']).optional(),
  }),
});

export class TaskController {
  /**
   * Action: Create a task.
   */
  static async create(req: RequestWithUser, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = req.user!.id;
      const role = req.user!.role;

      const task = await TaskService.createTask(req.body, userId, role);

      res.status(201).json({
        status: 'success',
        message: 'Task created successfully!',
        data: task,
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Action: List tasks with optional filters.
   */
  static async list(req: RequestWithUser, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = req.user!.id;
      const role = req.user!.role;

      const filters = {
        projectId: req.query.projectId as string,
        status: req.query.status as TaskStatus,
        priority: req.query.priority as TaskPriority,
        assignedToId: req.query.assignedToId as string,
        overdue: req.query.overdue === 'true',
      };

      const tasks = await TaskService.getTasks(userId, role, filters);

      res.status(200).json({
        status: 'success',
        data: tasks,
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Action: Fetch a single task by ID.
   */
  static async retrieve(req: RequestWithUser, res: Response, next: NextFunction): Promise<void> {
    try {
      const taskId = req.params.id;
      const userId = req.user!.id;
      const role = req.user!.role;

      const task = await TaskService.getTaskById(taskId, userId, role);

      res.status(200).json({
        status: 'success',
        data: task,
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Action: Update whole task properties (Admin only).
   */
  static async update(req: RequestWithUser, res: Response, next: NextFunction): Promise<void> {
    try {
      const taskId = req.params.id;
      const userId = req.user!.id;
      const role = req.user!.role;

      const task = await TaskService.updateTask(taskId, req.body, userId, role);

      res.status(200).json({
        status: 'success',
        message: 'Task updated successfully!',
        data: task,
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Action: Patch/transition task status (Admin or authorized Member).
   */
  static async updateStatus(req: RequestWithUser, res: Response, next: NextFunction): Promise<void> {
    try {
      const taskId = req.params.id;
      const { status } = req.body;
      const userId = req.user!.id;
      const role = req.user!.role;

      const task = await TaskService.updateTask(taskId, { status }, userId, role);

      res.status(200).json({
        status: 'success',
        message: 'Task status updated successfully!',
        data: task,
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Action: Delete a task (Admin only).
   */
  static async delete(req: RequestWithUser, res: Response, next: NextFunction): Promise<void> {
    try {
      const taskId = req.params.id;
      const userId = req.user!.id;
      const role = req.user!.role;

      const result = await TaskService.deleteTask(taskId, userId, role);

      res.status(200).json({
        status: 'success',
        message: result.message,
        data: result,
      });
    } catch (error) {
      next(error);
    }
  }
}
