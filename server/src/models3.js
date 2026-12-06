// Module 3 data model: the achievements a user has unlocked.
// Saving them keeps the achievement history, even if the tasks behind them are deleted later.
import mongoose from 'mongoose';

const { Schema, model } = mongoose;

const achievementSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    key: { type: String, required: true }, // which achievement, for example "tasks-10"
    unlockedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);
achievementSchema.index({ userId: 1, key: 1 }, { unique: true });

export const Achievement = model('Achievement', achievementSchema);

// Sticky notes: small coloured notes that float over every page, like Stickies on a Mac.
// A note is either text or a to-do list.
export const STICKY_COLORS = ['yellow', 'orange', 'green', 'blue', 'pink', 'purple'];
const stickyItemSchema = new Schema({ text: { type: String, default: '', maxlength: 300 }, done: { type: Boolean, default: false } }, { _id: false });
const stickySchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    kind: { type: String, enum: ['text', 'list'], default: 'text' },
    text: { type: String, default: '', maxlength: 5000 },
    items: { type: [stickyItemSchema], default: [] },
    color: { type: String, enum: STICKY_COLORS, default: 'yellow' },
    order: { type: Number, default: 0 },
  },
  {
    timestamps: true,
    // same shape as the other models: id instead of _id, no __v
    toJSON: { transform(doc, ret) { ret.id = ret._id.toString(); delete ret._id; delete ret.__v; return ret; } },
  }
);

export const StickyNote = model('StickyNote', stickySchema);
