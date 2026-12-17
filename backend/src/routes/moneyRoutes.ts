import { Router } from 'express';
import {
  createBill,
  createExpense,
  createIncome,
  deleteBill,
  deleteExpense,
  deleteIncome,
  getBills,
  getExpenses,
  getIncomes,
  updateBill,
  updateExpense,
  updateIncome,
} from '../controllers/moneyController.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();
router.use(requireAuth);

router.get('/expenses', getExpenses);
router.post('/expenses', createExpense);
router.patch('/expenses/:id', updateExpense);
router.delete('/expenses/:id', deleteExpense);

router.get('/incomes', getIncomes);
router.post('/incomes', createIncome);
router.patch('/incomes/:id', updateIncome);
router.delete('/incomes/:id', deleteIncome);

router.get('/bills', getBills);
router.post('/bills', createBill);
router.patch('/bills/:id', updateBill);
router.delete('/bills/:id', deleteBill);

export default router;
