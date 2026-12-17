import { Router } from 'express';
import {
  addGroceryItem,
  createGroceryList,
  deleteGroceryItem,
  deleteGroceryList,
  getGroceryLists,
  purchaseGroceryItem,
  revertGroceryItem,
  updateGroceryItem,
} from '../controllers/groceriesController.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();
router.use(requireAuth);

router.get('/lists', getGroceryLists);
router.post('/lists', createGroceryList);
router.delete('/lists/:listId', deleteGroceryList);
router.post('/lists/:listId/items', addGroceryItem);
router.patch('/lists/:listId/items/:itemId', updateGroceryItem);
router.post('/lists/:listId/items/:itemId/purchase', purchaseGroceryItem);
router.post('/lists/:listId/items/:itemId/revert', revertGroceryItem);
router.delete('/lists/:listId/items/:itemId', deleteGroceryItem);

export default router;
