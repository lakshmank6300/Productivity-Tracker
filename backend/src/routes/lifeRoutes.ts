import { Router } from 'express';
import {
  createHabit,
  createReminder,
  createRule,
  deleteHabit,
  deleteReminder,
  deleteRule,
  getHabits,
  getReminders,
  getRules,
  toggleHabit,
  updateHabit,
  updateReminder,
  updateRule,
} from '../controllers/lifeController.js';
import { requireAuth } from '../middleware/auth.js';

export const habitsRouter = Router();
habitsRouter.use(requireAuth);
habitsRouter.get('/', getHabits);
habitsRouter.post('/', createHabit);
habitsRouter.patch('/:id', updateHabit);
habitsRouter.post('/:id/toggle', toggleHabit);
habitsRouter.delete('/:id', deleteHabit);

export const remindersRouter = Router();
remindersRouter.use(requireAuth);
remindersRouter.get('/', getReminders);
remindersRouter.post('/', createReminder);
remindersRouter.patch('/:id', updateReminder);
remindersRouter.delete('/:id', deleteReminder);

export const rulesRouter = Router();
rulesRouter.use(requireAuth);
rulesRouter.get('/', getRules);
rulesRouter.post('/', createRule);
rulesRouter.patch('/:id', updateRule);
rulesRouter.delete('/:id', deleteRule);
