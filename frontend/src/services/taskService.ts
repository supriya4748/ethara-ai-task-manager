import { api } from './api';

export type TaskStatus = 'TODO' | 'IN_PROGRESS' | 'IN_REVIEW' | 'DONE';
export type TaskPriority = 'LOW' | 'MEDIUM' | 'HIGH';

export interface UserSummary {
  id: string;
  name: string;
  email: string;
  role: 'ADMIN' | 'MEMBER';
}

export interface TaskSummary {
  id: string;
  title: string;
  description: string | null;
  status: TaskStatus;
  priority: TaskPriority;
  dueDate: string;
  projectId: string;
  assignedToId: string | null;
  createdById: string;
  createdAt: string;
  updatedAt: string;
  assignedTo: UserSummary | null;
  createdBy: UserSummary;
  project: {
    id: string;
    name: string;
    ownerId?: string;
  };
}

export interface CreateTaskInput {
  title: string;
  description?: string;
  status?: TaskStatus;
  priority?: TaskPriority;
  dueDate: string;
  projectId: string;
  assignedToId?: string | null;
}

export interface UpdateTaskInput {
  title?: string;
  description?: string;
  status?: TaskStatus;
  priority?: TaskPriority;
  dueDate?: string;
  assignedToId?: string | null;
}

export interface TaskFilters {
  projectId?: string;
  status?: TaskStatus;
  priority?: TaskPriority;
  assignedToId?: string;
  overdue?: boolean;
}

export const taskService = {
  /**
   * Fetch all tasks filtered by custom parameters
   */
  getTasks: async (filters: TaskFilters = {}): Promise<TaskSummary[]> => {
    const params = new URLSearchParams();
    if (filters.projectId) params.append('projectId', filters.projectId);
    if (filters.status) params.append('status', filters.status);
    if (filters.priority) params.append('priority', filters.priority);
    if (filters.assignedToId) params.append('assignedToId', filters.assignedToId);
    if (filters.overdue !== undefined) params.append('overdue', String(filters.overdue));

    const response = await api.get('/tasks', { params });
    return response.data.data;
  },

  /**
   * Fetch a single task by ID
   */
  getTask: async (id: string): Promise<TaskSummary> => {
    const response = await api.get(`/tasks/${id}`);
    return response.data.data;
  },

  /**
   * Create a new task (Admin or Project Member)
   */
  createTask: async (data: CreateTaskInput): Promise<TaskSummary> => {
    const response = await api.post('/tasks', data);
    return response.data.data;
  },

  /**
   * Modify general task details (Admin only)
   */
  updateTask: async (id: string, data: UpdateTaskInput): Promise<TaskSummary> => {
    const response = await api.put(`/tasks/${id}`, data);
    return response.data.data;
  },

  /**
   * Patch/transition task status (Admin, or Assignee/Creator Member)
   */
  updateTaskStatus: async (id: string, status: TaskStatus): Promise<TaskSummary> => {
    const response = await api.patch(`/tasks/${id}/status`, { status });
    return response.data.data;
  },

  /**
   * Delete a task (Admin only)
   */
  deleteTask: async (id: string): Promise<void> => {
    await api.delete(`/tasks/${id}`);
  },
};
