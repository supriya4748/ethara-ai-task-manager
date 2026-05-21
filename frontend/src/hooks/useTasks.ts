import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { taskService, TaskFilters, UpdateTaskInput, TaskStatus } from '../services/taskService';

/**
 * Hook to retrieve tasks based on query filters (e.g. project context, status, assignee, overdue status).
 */
export const useTasksQuery = (filters: TaskFilters = {}) => {
  return useQuery({
    queryKey: ['tasks', filters],
    queryFn: () => taskService.getTasks(filters),
  });
};

/**
 * Hook to fetch a single task details context.
 */
export const useTaskQuery = (id: string) => {
  return useQuery({
    queryKey: ['task', id],
    queryFn: () => taskService.getTask(id),
    enabled: !!id,
  });
};

/**
 * Hook to create a new task. Invalidates general list caches.
 */
export const useCreateTaskMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: taskService.createTask,
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      queryClient.invalidateQueries({ queryKey: ['project', data.projectId] });
    },
  });
};

/**
 * Hook to edit general task details (Admin only).
 */
export const useUpdateTaskMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (variables: { id: string; data: UpdateTaskInput }) =>
      taskService.updateTask(variables.id, variables.data),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      queryClient.invalidateQueries({ queryKey: ['project', data.projectId] });
      queryClient.invalidateQueries({ queryKey: ['task', data.id] });
    },
  });
};

/**
 * Hook to patch/transition a task status (Admin or authorized Member).
 */
export const useUpdateTaskStatusMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (variables: { id: string; status: TaskStatus }) =>
      taskService.updateTaskStatus(variables.id, variables.status),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      queryClient.invalidateQueries({ queryKey: ['project', data.projectId] });
      queryClient.invalidateQueries({ queryKey: ['task', data.id] });
    },
  });
};

/**
 * Hook to delete a task.
 */
export const useDeleteTaskMutation = (projectId?: string) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: taskService.deleteTask,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      if (projectId) {
        queryClient.invalidateQueries({ queryKey: ['project', projectId] });
      }
    },
  });
};
