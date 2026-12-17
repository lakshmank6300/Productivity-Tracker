import type { Document } from 'mongoose';

export function serializeDoc(doc: Document): Record<string, unknown> {
  const obj = doc.toObject({ versionKey: false }) as Record<string, unknown>;
  const id = String(obj._id);
  delete obj._id;
  delete obj.__v;
  delete obj.userId;
  return { ...obj, id };
}
