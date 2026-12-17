import mongoose, { Schema, type Document, type Types } from 'mongoose';

export interface IPlannedFoodItem {
  id: string;
  name: string;
  quantity?: string;
  notes?: string;
}

export interface IPlannedMeal {
  id: string;
  mealName: string;
  items: IPlannedFoodItem[];
  notes?: string;
}

export interface IDietPlan extends Document {
  userId: Types.ObjectId;
  date: string; // YYYY-MM-DD
  breakfast: IPlannedMeal[];
  lunch: IPlannedMeal[];
  dinner: IPlannedMeal[];
  snacks: IPlannedMeal[];
  createdAt: Date;
  updatedAt: Date;
}

const plannedFoodItemSchema = new Schema<IPlannedFoodItem>(
  {
    id: { type: String, required: true },
    name: { type: String, required: true, trim: true },
    quantity: { type: String },
    notes: { type: String },
  },
  { _id: false }
);

const plannedMealSchema = new Schema<IPlannedMeal>(
  {
    id: { type: String, required: true },
    mealName: { type: String, required: true, trim: true },
    items: { type: [plannedFoodItemSchema], default: [] },
    notes: { type: String },
  },
  { _id: false }
);

const dietPlanSchema = new Schema<IDietPlan>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    date: { type: String, required: true },
    breakfast: { type: [plannedMealSchema], default: [] },
    lunch: { type: [plannedMealSchema], default: [] },
    dinner: { type: [plannedMealSchema], default: [] },
    snacks: { type: [plannedMealSchema], default: [] },
  },
  { timestamps: true }
);

dietPlanSchema.index({ userId: 1, date: 1 }, { unique: true });

export const DietPlan = mongoose.model<IDietPlan>('DietPlan', dietPlanSchema);

export interface IFoodIntake extends Document {
  userId: Types.ObjectId;
  clientId?: string;
  date: string;
  mealType: 'breakfast' | 'lunch' | 'dinner' | 'snacks';
  foodName: string;
  quantity?: string;
  timeConsumed: string;
  notes?: string;
  calories?: number;
  proteinG?: number;
  carbsG?: number;
  fatsG?: number;
  createdAt: Date;
  updatedAt: Date;
}

const foodIntakeSchema = new Schema<IFoodIntake>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    clientId: { type: String },
    date: { type: String, required: true },
    mealType: {
      type: String,
      enum: ['breakfast', 'lunch', 'dinner', 'snacks'],
      required: true,
    },
    foodName: { type: String, required: true, trim: true },
    quantity: { type: String },
    timeConsumed: { type: String, default: '12:00' },
    notes: { type: String },
    calories: { type: Number },
    proteinG: { type: Number },
    carbsG: { type: Number },
    fatsG: { type: Number },
  },
  { timestamps: true }
);

foodIntakeSchema.index({ userId: 1, date: 1 });

export const FoodIntake = mongoose.model<IFoodIntake>('FoodIntake', foodIntakeSchema);
