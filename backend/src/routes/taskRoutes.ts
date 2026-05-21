import { Router } from 'express';
import {
  TaskController,
  createTaskSchema,
  updateTaskSchema,
  updateTaskStatusSchema,
  queryTasksSchema,
} from '../controllers/taskController';
import { validateRequest } from '../middlewares/validate';
import { authenticateJWT } from '../middlewares/auth';

const router = Router();

// Apply JWT authentication to all task routes
router.use(authenticateJWT);

// Route: Get all tasks (Admin sees all; Member sees only their projects' tasks) with filters
router.get('/', validateRequest(queryTasksSchema), TaskController.list);

// Route: Get a specific task detail
router.get('/:id', TaskController.retrieve);

// Route: Create a new task (Admin or Project Member)
router.post('/', validateRequest(createTaskSchema), TaskController.create);

// Route: Update standard task properties (Admin only)
router.put('/:id', validateRequest(updateTaskSchema), TaskController.update);

// Route: Quick status/swimlane transition (Admin or Assignee/Creator Member)
router.patch('/:id/status', validateRequest(updateTaskStatusSchema), TaskController.updateStatus);

// Route: Delete a task (Admin only)
router.delete('/:id', TaskController.delete);

export default router;
