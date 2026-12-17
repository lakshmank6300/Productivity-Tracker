import mongoose, { Schema, type Document, type Types } from 'mongoose';

export interface ISelfCareCategory extends Document {
  userId: Types.ObjectId;
  clientId?: string;
  name: string;
  accent: 'orange' | 'purple' | 'pink' | 'blue' | 'green';
  isDefault: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const selfCareCategorySchema = new Schema<ISelfCareCategory>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    clientId: { type: String },
    name: { type: String, required: true, trim: true },
    accent: {
      type: String,
      enum: ['orange', 'purple', 'pink', 'blue', 'green'],
      default: 'blue',
    },
    isDefault: { type: Boolean, default: false },
  },
  { timestamps: true }
);

selfCareCategorySchema.index({ userId: 1, name: 1 });

export const SelfCareCategory = mongoose.model<ISelfCareCategory>(
  'SelfCareCategory',
  selfCareCategorySchema
);

export interface ISelfCareRoutine extends Document {
  userId: Types.ObjectId;
  categoryId: Types.ObjectId;
  clientId?: string;
  name: string;
  description?: string;
  productTag?: string;
  assignedWeekdays: number[];
  createdAt: Date;
  updatedAt: Date;
}

const selfCareRoutineSchema = new Schema<ISelfCareRoutine>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    categoryId: {
      type: Schema.Types.ObjectId,
      ref: 'SelfCareCategory',
      required: true,
      index: true,
    },
    clientId: { type: String },
    name: { type: String, required: true, trim: true },
    description: { type: String },
    productTag: { type: String },
    assignedWeekdays: { type: [Number], default: [0, 1, 2, 3, 4, 5, 6] },
  },
  { timestamps: true }
);

export const SelfCareRoutine = mongoose.model<ISelfCareRoutine>(
  'SelfCareRoutine',
  selfCareRoutineSchema
);

export interface ISelfCareCompletion extends Document {
  userId: Types.ObjectId;
  routineId: Types.ObjectId;
  date: string;
  completed: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const selfCareCompletionSchema = new Schema<ISelfCareCompletion>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    routineId: {
      type: Schema.Types.ObjectId,
      ref: 'SelfCareRoutine',
      required: true,
      index: true,
    },
    date: { type: String, required: true },
    completed: { type: Boolean, default: true },
  },
  { timestamps: true }
);

selfCareCompletionSchema.index({ userId: 1, routineId: 1, date: 1 }, { unique: true });

export const SelfCareCompletion = mongoose.model<ISelfCareCompletion>(
  'SelfCareCompletion',
  selfCareCompletionSchema
);

export interface ISelfCareProduct extends Document {
  userId: Types.ObjectId;
  clientId?: string;
  name: string;
  brand?: string;
  category: string;
  notes?: string;
  usageCount: number;
  lastUsedDate?: string;
  reminder?: string;
  createdAt: Date;
  updatedAt: Date;
}

const selfCareProductSchema = new Schema<ISelfCareProduct>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    clientId: { type: String },
    name: { type: String, required: true, trim: true },
    brand: { type: String },
    category: { type: String, required: true, trim: true },
    notes: { type: String },
    usageCount: { type: Number, default: 0 },
    lastUsedDate: { type: String },
    reminder: { type: String },
  },
  { timestamps: true }
);

export const SelfCareProduct = mongoose.model<ISelfCareProduct>(
  'SelfCareProduct',
  selfCareProductSchema
);
