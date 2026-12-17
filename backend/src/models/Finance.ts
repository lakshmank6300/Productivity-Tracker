import mongoose, { Schema, type Document, type Types } from 'mongoose';

export interface IExpense extends Document {
  userId: Types.ObjectId;
  clientId?: string;
  amount: number;
  description?: string;
  date: string;
  category:
    | 'Groceries'
    | 'Rent'
    | 'Gas'
    | 'Bills & subscriptions'
    | 'Loans & credit cards'
    | 'Fun & entertainment'
    | 'Clothes'
    | 'Other';
  source: 'manual' | 'grocery';
  purchaseId?: string;
  groceryListId?: string;
  groceryItemId?: string;
  createdAt: Date;
  updatedAt: Date;
}

const expenseSchema = new Schema<IExpense>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    clientId: { type: String },
    amount: { type: Number, required: true, min: 0 },
    description: { type: String, trim: true },
    date: { type: String, required: true, index: true },
    category: {
      type: String,
      enum: [
        'Groceries',
        'Rent',
        'Gas',
        'Bills & subscriptions',
        'Loans & credit cards',
        'Fun & entertainment',
        'Clothes',
        'Other',
      ],
      default: 'Other',
    },
    source: { type: String, enum: ['manual', 'grocery'], default: 'manual' },
    purchaseId: { type: String },
    groceryListId: { type: String },
    groceryItemId: { type: String },
  },
  { timestamps: true }
);

expenseSchema.index({ userId: 1, date: -1 });
expenseSchema.index(
  { userId: 1, purchaseId: 1 },
  { unique: true, partialFilterExpression: { purchaseId: { $type: 'string' } } }
);

export const Expense = mongoose.model<IExpense>('Expense', expenseSchema);

export interface IIncome extends Document {
  userId: Types.ObjectId;
  clientId?: string;
  source: string;
  amount: number;
  date: string;
  createdAt: Date;
  updatedAt: Date;
}

const incomeSchema = new Schema<IIncome>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    clientId: { type: String },
    source: { type: String, required: true, trim: true },
    amount: { type: Number, required: true, min: 0 },
    date: { type: String, required: true },
  },
  { timestamps: true }
);

incomeSchema.index({ userId: 1, date: -1 });

export const Income = mongoose.model<IIncome>('Income', incomeSchema);

export interface IBill extends Document {
  userId: Types.ObjectId;
  clientId?: string;
  name: string;
  amount: number;
  dueDate: string;
  paid: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const billSchema = new Schema<IBill>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    clientId: { type: String },
    name: { type: String, required: true, trim: true },
    amount: { type: Number, required: true, min: 0 },
    dueDate: { type: String, required: true },
    paid: { type: Boolean, default: false },
  },
  { timestamps: true }
);

billSchema.index({ userId: 1, dueDate: 1 });

export const Bill = mongoose.model<IBill>('Bill', billSchema);
