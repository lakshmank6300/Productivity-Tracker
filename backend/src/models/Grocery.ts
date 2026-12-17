import mongoose, { Schema, type Document, type Types } from 'mongoose';

export interface IGroceryList extends Document {
  userId: Types.ObjectId;
  clientId?: string;
  title: string;
  date: string;
  createdAt: Date;
  updatedAt: Date;
}

const groceryListSchema = new Schema<IGroceryList>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    clientId: { type: String },
    title: { type: String, required: true, trim: true },
    date: { type: String, required: true },
  },
  { timestamps: true }
);

groceryListSchema.index({ userId: 1, date: -1 });

export const GroceryList = mongoose.model<IGroceryList>('GroceryList', groceryListSchema);

export interface IGroceryItem extends Document {
  userId: Types.ObjectId;
  listId: Types.ObjectId;
  clientId?: string;
  name: string;
  quantity: string;
  unit?: string;
  price?: number;
  completed: boolean;
  purchaseDate?: string;
  purchaseId?: string;
  createdAt: Date;
  updatedAt: Date;
}

const groceryItemSchema = new Schema<IGroceryItem>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    listId: { type: Schema.Types.ObjectId, ref: 'GroceryList', required: true, index: true },
    clientId: { type: String },
    name: { type: String, required: true, trim: true },
    quantity: { type: String, default: '1' },
    unit: { type: String, default: '' },
    price: { type: Number },
    completed: { type: Boolean, default: false },
    purchaseDate: { type: String },
    purchaseId: { type: String },
  },
  { timestamps: true }
);

groceryItemSchema.index({ userId: 1, listId: 1 });
groceryItemSchema.index(
  { userId: 1, purchaseId: 1 },
  { unique: true, partialFilterExpression: { purchaseId: { $type: 'string' } } }
);

export const GroceryItem = mongoose.model<IGroceryItem>('GroceryItem', groceryItemSchema);
