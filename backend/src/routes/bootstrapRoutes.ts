import { Router } from 'express';
import { getBootstrapData } from '../controllers/bootstrapController.js';
import { importLocalData } from '../controllers/migrationController.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();
router.use(requireAuth);

router.get('/bootstrap', getBootstrapData);
router.post('/migration/import', importLocalData);

export default router;
