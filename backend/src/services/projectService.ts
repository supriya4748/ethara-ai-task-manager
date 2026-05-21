import { prisma } from '../config/db';

/**
 * Service orchestrating Project CRUD and Project Membership database operations.
 */
export class ProjectService {
  /**
   * Creates a new project in the database.
   */
  static async createProject(data: { name: string; description?: string; ownerId: string }) {
    const project = await prisma.project.create({
      data: {
        name: data.name.trim(),
        description: data.description?.trim(),
        ownerId: data.ownerId,
      },
      include: {
        owner: {
          select: { id: true, name: true, email: true },
        },
      },
    });

    // Automatically add the owner as the first member of the project
    await prisma.projectMember.create({
      data: {
        projectId: project.id,
        userId: data.ownerId,
      },
    });

    return project;
  }

  /**
   * Updates an existing project's metadata.
   */
  static async updateProject(projectId: string, data: { name: string; description?: string }) {
    const project = await prisma.project.findUnique({ where: { id: projectId } });
    if (!project) {
      const error: any = new Error('Project not found.');
      error.statusCode = 404;
      throw error;
    }

    return prisma.project.update({
      where: { id: projectId },
      data: {
        name: data.name.trim(),
        description: data.description?.trim(),
      },
      include: {
        owner: { select: { id: true, name: true, email: true } },
      },
    });
  }

  /**
   * Deletes a project along with cascading tasks and membership lists.
   */
  static async deleteProject(projectId: string) {
    const project = await prisma.project.findUnique({ where: { id: projectId } });
    if (!project) {
      const error: any = new Error('Project not found.');
      error.statusCode = 404;
      throw error;
    }

    return prisma.project.delete({ where: { id: projectId } });
  }

  /**
   * Retrieves a list of projects. 
   * Admins see all projects. Members see only projects they belong to or own.
   */
  static async getProjects(userId: string, role: 'ADMIN' | 'MEMBER') {
    return prisma.project.findMany({
      where:
        role === 'ADMIN'
          ? {}
          : {
              OR: [
                { ownerId: userId },
                {
                  members: {
                    some: { userId },
                  },
                },
              ],
            },
      include: {
        owner: { select: { id: true, name: true, email: true } },
        _count: {
          select: {
            tasks: true,
            members: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  /**
   * Retrieves full details for a single project.
   * Throws 403 if a member tries to access a project they don't belong to.
   */
  static async getProjectById(projectId: string, userId: string, role: 'ADMIN' | 'MEMBER') {
    const project = await prisma.project.findUnique({
      where: { id: projectId },
      include: {
        owner: { select: { id: true, name: true, email: true } },
        members: {
          include: {
            user: { select: { id: true, name: true, email: true, role: true } },
          },
        },
        _count: {
          select: { tasks: true },
        },
      },
    });

    if (!project) {
      const error: any = new Error('Project not found.');
      error.statusCode = 404;
      throw error;
    }

    // Access control: Members can only view projects they belong to
    if (role !== 'ADMIN' && project.ownerId !== userId) {
      const isMember = project.members.some((m) => m.userId === userId);
      if (!isMember) {
        const error: any = new Error('Access denied. You do not belong to this project.');
        error.statusCode = 403;
        throw error;
      }
    }

    return project;
  }

  /**
   * Adds a user to a project using their email.
   */
  static async addMemberToProject(projectId: string, email: string) {
    const project = await prisma.project.findUnique({ where: { id: projectId } });
    if (!project) {
      const error: any = new Error('Project not found.');
      error.statusCode = 404;
      throw error;
    }

    const userToAdd = await prisma.user.findUnique({
      where: { email: email.toLowerCase().trim() },
    });

    if (!userToAdd) {
      const error: any = new Error('No user found with this email address.');
      error.statusCode = 404;
      throw error;
    }

    // Check if user is already a member of this project
    const existingMembership = await prisma.projectMember.findUnique({
      where: {
        projectId_userId: {
          projectId,
          userId: userToAdd.id,
        },
      },
    });

    if (existingMembership) {
      const error: any = new Error('This user is already a member of the project.');
      error.statusCode = 400;
      throw error;
    }

    const newMembership = await prisma.projectMember.create({
      data: {
        projectId,
        userId: userToAdd.id,
      },
      include: {
        user: { select: { id: true, name: true, email: true, role: true } },
      },
    });

    return newMembership.user;
  }

  /**
   * Removes a member from a project membership.
   */
  static async removeMemberFromProject(projectId: string, userId: string) {
    const project = await prisma.project.findUnique({ where: { id: projectId } });
    if (!project) {
      const error: any = new Error('Project not found.');
      error.statusCode = 404;
      throw error;
    }

    // Prevent removing the project owner
    if (project.ownerId === userId) {
      const error: any = new Error('Cannot remove the project owner from project membership.');
      error.statusCode = 400;
      throw error;
    }

    const membership = await prisma.projectMember.findUnique({
      where: {
        projectId_userId: {
          projectId,
          userId,
        },
      },
    });

    if (!membership) {
      const error: any = new Error('This user is not a member of the project.');
      error.statusCode = 404;
      throw error;
    }

    await prisma.projectMember.delete({
      where: {
        projectId_userId: {
          projectId,
          userId,
        },
      },
    });

    return { userId, projectId, message: 'Member successfully removed.' };
  }
}
