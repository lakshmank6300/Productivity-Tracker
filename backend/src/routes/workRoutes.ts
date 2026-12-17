import { Router } from 'express';
import {
  createWorkTask,
  deleteWorkTask,
  getWorkTasks,
  toggleWorkTask,
  updateWorkTask,
} from '../controllers/workController.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();
router.use(requireAuth);

router.get('/', getWorkTasks);
router.post('/', createWorkTask);
router.patch('/:id', updateWorkTask);
router.patch('/:id/toggle', toggleWorkTask);
router.delete('/:id', deleteWorkTask);

export default router;
