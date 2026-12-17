import { Router } from 'express';
import {
  createCalendarEvent,
  deleteCalendarEvent,
  getCalendarEvents,
  updateCalendarEvent,
} from '../controllers/calendarController.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();
router.use(requireAuth);

router.get('/', getCalendarEvents);
router.post('/', createCalendarEvent);
router.patch('/:id', updateCalendarEvent);
router.delete('/:id', deleteCalendarEvent);

export default router;
