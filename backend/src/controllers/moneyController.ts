import type { Response } from 'express';
import { z } from 'zod';
import type { AuthenticatedRequest } from '../middleware/auth.js';
import { Bill, Expense, Income } from '../models/Finance.js';
import { AppError, asyncHandler, sendSuccess } from '../utils/apiResponse.js';
import { serializeDoc } from '../utils/serializers.js';

const expenseCategoryEnum = z.enum([
  'Groceries',
  'Rent',
  'Gas',
  'Bills & subscriptions',
  'Loans & credit cards',
  'Fun & entertainment',
  'Clothes',
  'Other',
]);

const expenseSchema = z.object({
  amount: z.number().min(0.01, 'Amount must be greater than 0'),
  description: z.string().optional(),
  date: z.string().min(1),
  category: expenseCategoryEnum.default('Other'),
  source: z.enum(['manual', 'grocery']).optional().default('manual'),
});

const incomeSchema = z.object({
  source: z.string().trim().min(1, 'Income source is required'),
  amount: z.number().min(0.01, 'Amount must be greater than 0'),
  date: z.string().min(1),
});

const billSchema = z.object({
  name: z.string().trim().min(1, 'Bill name is required'),
  amount: z.number().min(0, 'Amount must be 0 or greater'),
  dueDate: z.string().min(1),
  paid: z.boolean().optional().default(false),
});

export const getExpenses = asyncHandler(
  async (req: AuthenticatedRequest, res: Response) => {
    const userId = req.user!.userId;
    const { month, from, to, page, limit } = req.query;
    const filter: Record<string, unknown> = { userId };

    if (typeof month === 'string' && month) {
      filter.date = { $regex: `^${month}` };
    } else if (typeof from === 'string' || typeof to === 'string') {
      filter.date = {
        ...(typeof from === 'string' && from ? { $gte: from } : {}),
        ...(typeof to === 'string' && to ? { $lte: to } : {}),
      };
    }

    const query = Expense.find(filter).sort({ date: -1, createdAt: -1 });
    if (page && limit) {
      const p = Math.max(1, Number(page) || 1);
      const l = Math.min(200, Math.max(1, Number(limit) || 50));
      query.skip((p - 1) * l).limit(l);
    }

    const items = await query.exec();
    sendSuccess(
      res,
      'Expenses retrieved',
      items.map((e) => serializeDoc(e))
    );
  }
);

export const createExpense = asyncHandler(
  async (req: AuthenticatedRequest, res: Response) => {
    const data = expenseSchema.parse(req.body);
    const ex = await Expense.create({ ...data, userId: req.user!.userId });
    sendSuccess(res, 'Expense added', serializeDoc(ex), 201);
  }
);

export const updateExpense = asyncHandler(
  async (req: AuthenticatedRequest, res: Response) => {
    const patch = expenseSchema.partial().parse(req.body);
    const ex = await Expense.findOneAndUpdate(
      { _id: req.params.id, userId: req.user!.userId },
      { $set: patch },
      { new: true, runValidators: true }
    );
    if (!ex) {
      throw new AppError('Expense not found', 404);
    }
    sendSuccess(res, 'Expense updated', serializeDoc(ex));
  }
);

export const deleteExpense = asyncHandler(
  async (req: AuthenticatedRequest, res: Response) => {
    const deleted = await Expense.findOneAndDelete({
      _id: req.params.id,
      userId: req.user!.userId,
    });
    if (!deleted) {
      throw new AppError('Expense not found', 404);
    }
    sendSuccess(res, 'Expense deleted', { id: req.params.id });
  }
);

export const getIncomes = asyncHandler(
  async (req: AuthenticatedRequest, res: Response) => {
    const items = await Income.find({ userId: req.user!.userId }).sort({
      date: -1,
    });
    sendSuccess(
      res,
      'Income entries retrieved',
      items.map((i) => serializeDoc(i))
    );
  }
);

export const createIncome = asyncHandler(
  async (req: AuthenticatedRequest, res: Response) => {
    const data = incomeSchema.parse(req.body);
    const inc = await Income.create({ ...data, userId: req.user!.userId });
    sendSuccess(res, 'Income added', serializeDoc(inc), 201);
  }
);

export const updateIncome = asyncHandler(
  async (req: AuthenticatedRequest, res: Response) => {
    const patch = incomeSchema.partial().parse(req.body);
    const inc = await Income.findOneAndUpdate(
      { _id: req.params.id, userId: req.user!.userId },
      { $set: patch },
      { new: true, runValidators: true }
    );
    if (!inc) {
      throw new AppError('Income entry not found', 404);
    }
    sendSuccess(res, 'Income updated', serializeDoc(inc));
  }
);

export const deleteIncome = asyncHandler(
  async (req: AuthenticatedRequest, res: Response) => {
    const deleted = await Income.findOneAndDelete({
      _id: req.params.id,
      userId: req.user!.userId,
    });
    if (!deleted) {
      throw new AppError('Income entry not found', 404);
    }
    sendSuccess(res, 'Income deleted', { id: req.params.id });
  }
);

export const getBills = asyncHandler(
  async (req: AuthenticatedRequest, res: Response) => {
    const items = await Bill.find({ userId: req.user!.userId }).sort({
      dueDate: 1,
    });
    sendSuccess(
      res,
      'Bills retrieved',
      items.map((b) => serializeDoc(b))
    );
  }
);

export const createBill = asyncHandler(
  async (req: AuthenticatedRequest, res: Response) => {
    const data = billSchema.parse(req.body);
    const bill = await Bill.create({ ...data, userId: req.user!.userId });
    sendSuccess(res, 'Bill added', serializeDoc(bill), 201);
  }
);

export const updateBill = asyncHandler(
  async (req: AuthenticatedRequest, res: Response) => {
    const patch = billSchema.partial().parse(req.body);
    const bill = await Bill.findOneAndUpdate(
      { _id: req.params.id, userId: req.user!.userId },
      { $set: patch },
      { new: true, runValidators: true }
    );
    if (!bill) {
      throw new AppError('Bill not found', 404);
    }
    sendSuccess(res, 'Bill updated', serializeDoc(bill));
  }
);

export const deleteBill = asyncHandler(
  async (req: AuthenticatedRequest, res: Response) => {
    const deleted = await Bill.findOneAndDelete({
      _id: req.params.id,
      userId: req.user!.userId,
    });
    if (!deleted) {
      throw new AppError('Bill not found', 404);
    }
    sendSuccess(res, 'Bill deleted', { id: req.params.id });
  }
);
