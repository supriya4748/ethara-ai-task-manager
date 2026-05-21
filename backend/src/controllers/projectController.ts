import { Response, NextFunction } from 'express';
import { z } from 'zod';
import { ProjectService } from '../services/projectService';
import { RequestWithUser } from '../middlewares/auth';

// Zod validation schema for creating a project
export const createProjectSchema = z.object({
  body: z.object({
    name: z.string({ required_error: 'Project name is required' }).min(2, 'Project name must be at least 2 characters'),
    description: z.string().optional(),
  }),
});

// Zod validation schema for updating a project
export const updateProjectSchema = z.object({
  params: z.object({
    id: z.string().uuid('Invalid project ID format'),
  }),
  body: z.object({
    name: z.string({ required_error: 'Project name is required' }).min(2, 'Project name must be at least 2 characters'),
    description: z.string().optional(),
  }),
});

// Zod validation schema for adding members
export const addMemberSchema = z.object({
  params: z.object({
    id: z.string().uuid('Invalid project ID format'),
  }),
  body: z.object({
    email: z.string({ required_error: 'Member email is required' }).email('Please provide a valid email address'),
  }),
});

export class ProjectController {
  /**
   * Action handler for creating projects.
   */
  static async create(req: RequestWithUser, res: Response, next: NextFunction): Promise<void> {
    try {
      const { name, description } = req.body;
      const ownerId = req.user!.id; // Non-null assertion since it passes authenticateJWT

      const project = await ProjectService.createProject({
        name,
        description,
        ownerId,
      });

      res.status(201).json({
        status: 'success',
        message: 'Project created successfully!',
        data: project,
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Action handler for retrieving all accessible projects.
   */
  static async list(req: RequestWithUser, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = req.user!.id;
      const role = req.user!.role;

      const projects = await ProjectService.getProjects(userId, role);

      res.status(200).json({
        status: 'success',
        data: projects,
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Action handler for getting a single project's details.
   */
  static async retrieve(req: RequestWithUser, res: Response, next: NextFunction): Promise<void> {
    try {
      const projectId = req.params.id;
      const userId = req.user!.id;
      const role = req.user!.role;

      const project = await ProjectService.getProjectById(projectId, userId, role);

      res.status(200).json({
        status: 'success',
        data: project,
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Action handler for updating a project.
   */
  static async update(req: RequestWithUser, res: Response, next: NextFunction): Promise<void> {
    try {
      const projectId = req.params.id;
      const { name, description } = req.body;

      const updatedProject = await ProjectService.updateProject(projectId, {
        name,
        description,
      });

      res.status(200).json({
        status: 'success',
        message: 'Project updated successfully!',
        data: updatedProject,
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Action handler for deleting projects.
   */
  static async delete(req: RequestWithUser, res: Response, next: NextFunction): Promise<void> {
    try {
      const projectId = req.params.id;

      await ProjectService.deleteProject(projectId);

      res.status(200).json({
        status: 'success',
        message: 'Project deleted successfully!',
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Action handler for adding project membership.
   */
  static async addMember(req: RequestWithUser, res: Response, next: NextFunction): Promise<void> {
    try {
      const projectId = req.params.id;
      const { email } = req.body;

      const newMember = await ProjectService.addMemberToProject(projectId, email);

      res.status(200).json({
        status: 'success',
        message: 'Member added to project successfully!',
        data: newMember,
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Action handler for removing project membership.
   */
  static async removeMember(req: RequestWithUser, res: Response, next: NextFunction): Promise<void> {
    try {
      const projectId = req.params.id;
      const userId = req.params.userId;

      const result = await ProjectService.removeMemberFromProject(projectId, userId);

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
