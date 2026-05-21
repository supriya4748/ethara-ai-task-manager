import { api } from './api';

export interface UserSummary {
  id: string;
  name: string;
  email: string;
  role: 'ADMIN' | 'MEMBER';
}

export interface ProjectSummary {
  id: string;
  name: string;
  description: string | null;
  ownerId: string;
  createdAt: string;
  owner: UserSummary;
  _count?: {
    tasks: number;
    members: number;
  };
}

export interface ProjectDetail extends ProjectSummary {
  members: Array<{
    id: string;
    projectId: string;
    userId: string;
    joinedAt: string;
    user: UserSummary;
  }>;
}

export const projectService = {
  /**
   * Fetches all projects accessible by the current authenticated user.
   */
  getProjects: async (): Promise<ProjectSummary[]> => {
    const response = await api.get('/projects');
    return response.data.data;
  },

  /**
   * Fetches full metadata and member roster for a specific project.
   */
  getProject: async (id: string): Promise<ProjectDetail> => {
    const response = await api.get(`/projects/${id}`);
    return response.data.data;
  },

  /**
   * Admin Only: Creates a new project in the database.
   */
  createProject: async (data: { name: string; description?: string }): Promise<ProjectSummary> => {
    const response = await api.post('/projects', data);
    return response.data.data;
  },

  /**
   * Admin Only: Updates metadata for a project.
   */
  updateProject: async (id: string, data: { name: string; description?: string }): Promise<ProjectSummary> => {
    const response = await api.put(`/projects/${id}`, data);
    return response.data.data;
  },

  /**
   * Admin Only: Deletes a project.
   */
  deleteProject: async (id: string): Promise<void> => {
    await api.delete(`/projects/${id}`);
  },

  /**
   * Admin Only: Invites a team member by email to join a project.
   */
  addMember: async (projectId: string, email: string): Promise<UserSummary> => {
    const response = await api.post(`/projects/${projectId}/members`, { email });
    return response.data.data;
  },

  /**
   * Admin Only: Evicts a team member from a project.
   */
  removeMember: async (projectId: string, userId: string): Promise<void> => {
    await api.delete(`/projects/${projectId}/members/${userId}`);
  },
};
