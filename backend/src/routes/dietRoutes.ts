import { Router } from 'express';
import {
  addFoodIntake,
  addPlannedMeal,
  copyLastWeekDiet,
  deleteFoodIntake,
  deletePlannedMeal,
  getDietPlans,
  getFoodIntake,
  updateFoodIntake,
  updatePlannedMeal,
} from '../controllers/dietController.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();
router.use(requireAuth);

router.get('/plans', getDietPlans);
router.post('/plans/copy-last-week', copyLastWeekDiet);
router.post('/plans/:date/:slot', addPlannedMeal);
router.patch('/plans/:date/:slot/:mealId', updatePlannedMeal);
router.delete('/plans/:date/:slot/:mealId', deletePlannedMeal);

router.get('/intake', getFoodIntake);
router.post('/intake', addFoodIntake);
router.patch('/intake/:id', updateFoodIntake);
router.delete('/intake/:id', deleteFoodIntake);

export default router;
