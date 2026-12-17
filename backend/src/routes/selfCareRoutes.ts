import { Router } from 'express';
import {
  copySelfCareDayRoutine,
  createSelfCareCategory,
  createSelfCareProduct,
  createSelfCareRoutine,
  deleteSelfCareCategory,
  deleteSelfCareProduct,
  deleteSelfCareRoutine,
  getSelfCareCategories,
  getSelfCareCompletions,
  getSelfCareProducts,
  getSelfCareRoutines,
  logProductUse,
  toggleSelfCareCompletion,
  updateSelfCareCategory,
  updateSelfCareProduct,
  updateSelfCareRoutine,
} from '../controllers/selfCareController.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();
router.use(requireAuth);

router.get('/categories', getSelfCareCategories);
router.post('/categories', createSelfCareCategory);
router.patch('/categories/:id', updateSelfCareCategory);
router.delete('/categories/:id', deleteSelfCareCategory);

router.get('/routines', getSelfCareRoutines);
router.post('/routines', createSelfCareRoutine);
router.post('/routines/copy-day', copySelfCareDayRoutine);
router.patch('/routines/:id', updateSelfCareRoutine);
router.delete('/routines/:id', deleteSelfCareRoutine);
router.post('/routines/:id/toggle', toggleSelfCareCompletion);
router.get('/completions', getSelfCareCompletions);

router.get('/products', getSelfCareProducts);
router.post('/products', createSelfCareProduct);
router.patch('/products/:id', updateSelfCareProduct);
router.delete('/products/:id', deleteSelfCareProduct);
router.post('/products/:id/use', logProductUse);

export default router;
