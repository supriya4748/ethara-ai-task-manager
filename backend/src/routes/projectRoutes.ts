import { Router } from 'express';
import { ProjectController, createProjectSchema, updateProjectSchema, addMemberSchema } from '../controllers/projectController';
import { validateRequest } from '../middlewares/validate';
import { authenticateJWT, authorizeRoles } from '../middlewares/auth';

const router = Router();

// Apply authentication middleware to all project endpoints
router.use(authenticateJWT);

// Route: Get all accessible projects
router.get('/', ProjectController.list);

// Route: Get details for a single project (Internal role checks applied in controller)
router.get('/:id', ProjectController.retrieve);

// Route: Create a new project (Admin Only)
router.post('/', authorizeRoles('ADMIN'), validateRequest(createProjectSchema), ProjectController.create);

// Route: Update project details (Admin Only)
router.put('/:id', authorizeRoles('ADMIN'), validateRequest(updateProjectSchema), ProjectController.update);

// Route: Delete a project (Admin Only)
router.delete('/:id', authorizeRoles('ADMIN'), ProjectController.delete);

// Route: Add a member to a project's roster (Admin Only)
router.post('/:id/members', authorizeRoles('ADMIN'), validateRequest(addMemberSchema), ProjectController.addMember);

// Route: Remove a member from a project's roster (Admin Only)
router.delete('/:id/members/:userId', authorizeRoles('ADMIN'), ProjectController.removeMember);

export default router;
