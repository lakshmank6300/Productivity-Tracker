import { Router } from 'express';
import {
  completeExerciseOnDate,
  createScheduledExercise,
  createWorkoutRecord,
  deleteScheduledExercise,
  deleteWorkoutRecord,
  getDueWorkoutsForDate,
  getScheduledExercises,
  getSplits,
  getWorkoutRecords,
  reorderScheduledExercises,
  rescheduleWorkoutOnDate,
  skipWorkoutOnDate,
  updateScheduledExercise,
  updateSplit,
  updateWorkoutRecord,
} from '../controllers/fitnessController.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();
router.use(requireAuth);

router.get('/splits', getSplits);
router.put('/splits/:weekday', updateSplit);

router.get('/exercises', getScheduledExercises);
router.post('/exercises', createScheduledExercise);
router.post('/exercises/reorder', reorderScheduledExercises);
router.patch('/exercises/:id', updateScheduledExercise);
router.delete('/exercises/:id', deleteScheduledExercise);

router.get('/due', getDueWorkoutsForDate);

router.get('/records', getWorkoutRecords);
router.post('/records', createWorkoutRecord);
router.post('/records/complete-exercise', completeExerciseOnDate);
router.post('/records/skip', skipWorkoutOnDate);
router.post('/records/reschedule', rescheduleWorkoutOnDate);
router.patch('/records/:id', updateWorkoutRecord);
router.delete('/records/:id', deleteWorkoutRecord);

export default router;
