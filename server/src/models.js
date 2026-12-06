import mongoose from 'mongoose';

const { Schema, model } = mongoose;

// Shared settings for every collection:
// - timestamps adds createdAt and updatedAt automatically
// - toJSON sends "id" instead of "_id" (so the React pages work unchanged)
//   and never sends the password hash
const options = {
  timestamps: true,
  toJSON: {
    virtuals: true,
    versionKey: false,
    transform: (doc, ret) => {
      delete ret._id;
      delete ret.passwordHash;
      return ret;
    },
  },
};

const owner = { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true };

const userSchema = new Schema({
  name: { type: String, required: true, trim: true },
  // email is empty for people who sign in only with their phone number
  email: { type: String, lowercase: true, trim: true },
  emailVerified: { type: Boolean, default: false },
  // sign-in is done by Firebase; this links the Firebase account to this user
  firebaseUid: { type: String, unique: true, sparse: true },
  authProviders: { type: [String], default: [] }, // 'password', 'google.com', 'facebook.com', 'phone'
  // only accounts made before Firebase sign-in still have this
  passwordHash: { type: String },
  phone: { type: String, default: '' },
  phoneVerified: { type: Boolean, default: false },
  bio: { type: String, default: '' },
  // profile picture: a small square JPEG made in the browser, kept as a data URL (empty = show the initials)
  avatar: { type: String, default: '' },
  // guest accounts (Continue as guest): deleted with all their records at logout or when this time is over
  isGuest: { type: Boolean, default: false },
  guestExpiresAt: { type: Date },
  // Settings & Preferences (Module 3). Every user gets these defaults.
  settings: {
    notificationsEnabled: { type: Boolean, default: true },
    notify: {
      reminders: { type: Boolean, default: true },
      tasks: { type: Boolean, default: true },
      events: { type: Boolean, default: true },
      goals: { type: Boolean, default: true },
      habits: { type: Boolean, default: true },
      focus: { type: Boolean, default: true },
    },
    dailyTaskGoal: { type: Number, default: 3, min: 1, max: 50 },     // tasks to finish per day
    dailyFocusGoal: { type: Number, default: 50, min: 5, max: 720 },  // focus minutes per day
    focusMinutes: { type: Number, default: 25, min: 1, max: 180 },    // Pomodoro length
    breakMinutes: { type: Number, default: 5, min: 1, max: 60 },
    timerSound: { type: Boolean, default: true },
    weekStartsOn: { type: String, enum: ['sunday', 'monday'], default: 'sunday' },
    // Appearance (Settings > Appearance)
    menuPosition: { type: String, enum: ['side', 'top'], default: 'side' }, // where the main menu is on wide screens
    topMenuStyle: { type: String, enum: ['bar', 'buttons'], default: 'bar' }, // when the menu is on top
    menuLabels: { type: String, enum: ['both', 'names', 'icons'], default: 'both' },
    accent: { type: String, enum: ['gold', 'green', 'blue', 'rose', 'purple'], default: 'gold' },
    textSize: { type: String, enum: ['normal', 'large', 'xlarge'], default: 'normal' },
    mode: { type: String, enum: ['night', 'day'], default: 'night' }, // dark or light (day)
    font: { type: String, enum: ['space', 'grunge', 'classic', 'elegant', 'modern'], default: 'space' }, // font style
    motion: { type: String, enum: ['full', 'calm'], default: 'full' }, // animations: full or calm
    dayChrome: { type: String, enum: ['dark', 'light'], default: 'dark' }, // the menu by day: black or white
  },
}, options);

// one account per email, but many accounts may have no email (phone sign-in)
userSchema.index({ email: 1 }, { unique: true, partialFilterExpression: { email: { $type: 'string' } } });

export const User = model('User', userSchema);

// The old database has a plain unique index on email, which would allow only one
// account without an email. Replace it once with the index above.
export async function fixUserIndexes() {
  try {
    const indexes = await User.collection.indexes();
    const old = indexes.find((i) => i.name === 'email_1' && !i.partialFilterExpression);
    if (old) await User.collection.dropIndex('email_1');
  } catch (err) {
    if (err.codeName !== 'NamespaceNotFound') console.warn('Index check:', err.message);
  }
  await User.createIndexes();
}

export const Note = model('Note', new Schema({
  userId: owner,
  title: { type: String, default: 'Untitled' },
  content: { type: String, default: '' },
  tags: { type: [String], default: [] },
  isPinned: { type: Boolean, default: false },
  isArchived: { type: Boolean, default: false },
}, options));

export const Task = model('Task', new Schema({
  userId: owner,
  title: { type: String, required: true },
  description: { type: String, default: '' },
  type: { type: String, enum: ['daily', 'long_term'], default: 'daily' },
  priority: { type: String, enum: ['low', 'medium', 'high'], default: 'medium' },
  status: { type: String, enum: ['todo', 'in_progress', 'completed'], default: 'todo' },
  deadline: { type: String, default: null }, // "YYYY-MM-DD"
  completedAt: { type: Date, default: null },
}, options));

export const Event = model('Event', new Schema({
  userId: owner,
  title: { type: String, required: true },
  description: { type: String, default: '' },
  date: { type: String, required: true },      // "YYYY-MM-DD"
  startTime: { type: String, required: true }, // "HH:MM"
  endTime: { type: String, default: null },
  reminderMinutes: { type: Number, default: null }, // minutes before; null = no reminder
}, options));
