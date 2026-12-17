import crypto from 'node:crypto';
import type { Response } from 'express';
import { z } from 'zod';
import type { AuthenticatedRequest } from '../middleware/auth.js';
import { Expense } from '../models/Finance.js';
import { GroceryItem, GroceryList } from '../models/Grocery.js';
import { AppError, asyncHandler, sendSuccess } from '../utils/apiResponse.js';
import { serializeDoc } from '../utils/serializers.js';

const createListSchema = z.object({
  title: z.string().trim().min(1, 'List title is required'),
  date: z.string().min(1, 'List date is required'),
});

const createItemSchema = z.object({
  name: z.string().trim().min(1, 'Item name is required'),
  quantity: z.string().optional().default('1'),
  unit: z.string().optional().default(''),
});

const updateItemSchema = z.object({
  name: z.string().trim().min(1).optional(),
  quantity: z.string().optional(),
  unit: z.string().optional(),
  price: z.number().min(0).optional(),
  purchaseDate: z.string().optional(),
});

const purchaseSchema = z.object({
  price: z.number().min(0, 'Price must be 0 or greater'),
  purchaseDate: z.string().min(1, 'Purchase date is required'),
});

function formatGroceryExpenseDesc(name: string, quantity: string, unit?: string): string {
  const qty = [quantity, unit].filter(Boolean).join(' ').trim();
  return qty ? `${name} (${qty})` : name;
}

export const getGroceryLists = asyncHandler(
  async (req: AuthenticatedRequest, res: Response) => {
    const userId = req.user!.userId;
    const lists = await GroceryList.find({ userId }).sort({ createdAt: -1 });
    const items = await GroceryItem.find({ userId }).sort({ createdAt: 1 });

    const itemsByList = new Map<string, ReturnType<typeof serializeDoc>[]>();
    items.forEach((it) => {
      const lid = it.listId.toString();
      if (!itemsByList.has(lid)) itemsByList.set(lid, []);
      itemsByList.get(lid)!.push(serializeDoc(it));
    });

    const data = lists.map((list) => ({
      ...serializeDoc(list),
      items: itemsByList.get(list._id.toString()) ?? [],
    }));

    sendSuccess(res, 'Grocery lists retrieved', data);
  }
);

export const createGroceryList = asyncHandler(
  async (req: AuthenticatedRequest, res: Response) => {
    const data = createListSchema.parse(req.body);
    const list = await GroceryList.create({ ...data, userId: req.user!.userId });
    sendSuccess(
      res,
      'Grocery list created',
      { ...serializeDoc(list), items: [] },
      201
    );
  }
);

export const deleteGroceryList = asyncHandler(
  async (req: AuthenticatedRequest, res: Response) => {
    const userId = req.user!.userId;
    const deleted = await GroceryList.findOneAndDelete({
      _id: req.params.listId,
      userId,
    });
    if (!deleted) {
      throw new AppError('Grocery list not found', 404);
    }
    await GroceryItem.deleteMany({ listId: deleted._id, userId });
    sendSuccess(res, 'Grocery list deleted', { id: req.params.listId });
  }
);

export const addGroceryItem = asyncHandler(
  async (req: AuthenticatedRequest, res: Response) => {
    const userId = req.user!.userId;
    const list = await GroceryList.findOne({ _id: req.params.listId, userId });
    if (!list) {
      throw new AppError('Grocery list not found', 404);
    }
    const data = createItemSchema.parse(req.body);
    const item = await GroceryItem.create({
      userId,
      listId: list._id,
      name: data.name,
      quantity: data.quantity || '1',
      unit: data.unit || '',
      completed: false,
    });
    sendSuccess(res, 'Grocery item added', serializeDoc(item), 201);
  }
);

export const purchaseGroceryItem = asyncHandler(
  async (req: AuthenticatedRequest, res: Response) => {
    const userId = req.user!.userId;
    const { price, purchaseDate } = purchaseSchema.parse(req.body);

    const item = await GroceryItem.findOne({
      _id: req.params.itemId,
      listId: req.params.listId,
      userId,
    });
    if (!item) {
      throw new AppError('Grocery item not found', 404);
    }

    const purchaseId =
      item.purchaseId || `pur_${crypto.randomBytes(6).toString('hex')}`;
    item.completed = true;
    item.price = price;
    item.purchaseDate = purchaseDate;
    item.purchaseId = purchaseId;
    await item.save();

    const description = formatGroceryExpenseDesc(
      item.name,
      item.quantity,
      item.unit
    );

    const expense = await Expense.findOneAndUpdate(
      { userId, purchaseId },
      {
        $set: {
          amount: price,
          description,
          date: purchaseDate,
          category: 'Groceries',
          source: 'grocery',
          groceryListId: req.params.listId,
          groceryItemId: item._id.toString(),
        },
        $setOnInsert: {
          userId,
          purchaseId,
        },
      },
      { new: true, upsert: true, runValidators: true }
    );

    sendSuccess(res, 'Grocery purchase recorded and synced to Money', {
      item: serializeDoc(item),
      expense: serializeDoc(expense),
    });
  }
);

export const updateGroceryItem = asyncHandler(
  async (req: AuthenticatedRequest, res: Response) => {
    const userId = req.user!.userId;
    const patch = updateItemSchema.parse(req.body);

    const item = await GroceryItem.findOne({
      _id: req.params.itemId,
      listId: req.params.listId,
      userId,
    });
    if (!item) {
      throw new AppError('Grocery item not found', 404);
    }

    if (patch.name !== undefined) item.name = patch.name;
    if (patch.quantity !== undefined) item.quantity = patch.quantity;
    if (patch.unit !== undefined) item.unit = patch.unit;
    if (patch.price !== undefined) item.price = patch.price;
    if (patch.purchaseDate !== undefined) item.purchaseDate = patch.purchaseDate;
    await item.save();

    let updatedExpense = null;
    if (item.completed && item.purchaseId) {
      const description = formatGroceryExpenseDesc(
        item.name,
        item.quantity,
        item.unit
      );
      updatedExpense = await Expense.findOneAndUpdate(
        { userId, purchaseId: item.purchaseId },
        {
          $set: {
            amount: item.price ?? 0,
            description,
            date: item.purchaseDate || new Date().toISOString().slice(0, 10),
          },
        },
        { new: true }
      );
    }

    sendSuccess(res, 'Grocery item updated', {
      item: serializeDoc(item),
      expense: updatedExpense ? serializeDoc(updatedExpense) : null,
    });
  }
);

export const revertGroceryItem = asyncHandler(
  async (req: AuthenticatedRequest, res: Response) => {
    const userId = req.user!.userId;
    const { removeLinkedExpense } = z
      .object({ removeLinkedExpense: z.boolean().optional().default(true) })
      .parse(req.body || {});

    const item = await GroceryItem.findOne({
      _id: req.params.itemId,
      listId: req.params.listId,
      userId,
    });
    if (!item) {
      throw new AppError('Grocery item not found', 404);
    }

    const oldPurchaseId = item.purchaseId;
    item.completed = false;
    item.price = undefined;
    item.purchaseDate = undefined;
    item.purchaseId = undefined;
    await item.save();

    if (removeLinkedExpense && oldPurchaseId) {
      await Expense.deleteOne({ userId, purchaseId: oldPurchaseId });
    }

    sendSuccess(res, 'Grocery item reverted to pending', {
      item: serializeDoc(item),
      removedPurchaseId: removeLinkedExpense ? oldPurchaseId : null,
    });
  }
);

export const deleteGroceryItem = asyncHandler(
  async (req: AuthenticatedRequest, res: Response) => {
    const userId = req.user!.userId;
    const deleteLinkedExpense = req.query.deleteLinkedExpense === 'true';

    const item = await GroceryItem.findOneAndDelete({
      _id: req.params.itemId,
      listId: req.params.listId,
      userId,
    });
    if (!item) {
      throw new AppError('Grocery item not found', 404);
    }

    if (deleteLinkedExpense && item.purchaseId) {
      await Expense.deleteOne({ userId, purchaseId: item.purchaseId });
    }

    sendSuccess(res, 'Grocery item deleted', {
      id: req.params.itemId,
      deletedExpensePurchaseId: deleteLinkedExpense ? item.purchaseId : null,
    });
  }
);
