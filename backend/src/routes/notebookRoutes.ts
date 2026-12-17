import { Router } from 'express';
import {
  createNote,
  deleteNote,
  getNotes,
  updateNote,
} from '../controllers/notebookController.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();
router.use(requireAuth);

router.get('/', getNotes);
router.post('/', createNote);
router.patch('/:id', updateNote);
router.delete('/:id', deleteNote);

export default router;
