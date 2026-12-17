import { Router } from 'express';
import {
  createScheduleItem,
  createTracker,
  deleteScheduleItem,
  deleteTracker,
  getDayMeta,
  getScheduleItems,
  getTrackers,
  toggleTrackerDate,
  updateScheduleItem,
  upsertDayMeta,
} from '../controllers/todayController.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();
router.use(requireAuth);

router.get('/schedule', getScheduleItems);
router.post('/schedule', createScheduleItem);
router.patch('/schedule/:id', updateScheduleItem);
router.delete('/schedule/:id', deleteScheduleItem);

router.get('/trackers', getTrackers);
router.post('/trackers', createTracker);
router.post('/trackers/:id/toggle', toggleTrackerDate);
router.delete('/trackers/:id', deleteTracker);

router.get('/day-meta', getDayMeta);
router.put('/day-meta/:date', upsertDayMeta);

export default router;
