import mongoose, { Schema, type Document, type Types } from 'mongoose';

export interface INotebook extends Document {
  userId: Types.ObjectId;
  clientId?: string;
  title: string;
  contentHtml: string;
  createdDate: string;
  updatedDate: string;
  createdAt: Date;
  updatedAt: Date;
}

const notebookSchema = new Schema<INotebook>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    clientId: { type: String },
    title: { type: String, default: 'Untitled' },
    contentHtml: { type: String, default: '' },
    createdDate: { type: String, required: true },
    updatedDate: { type: String, required: true },
  },
  { timestamps: true }
);

notebookSchema.index({ userId: 1, updatedAt: -1 });

export const Notebook = mongoose.model<INotebook>('Notebook', notebookSchema);
