import { Router } from 'express';
import { getMonthlyAnalysis } from '../controllers/analysisController.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();
router.use(requireAuth);

router.get('/monthly', getMonthlyAnalysis);

export default router;
