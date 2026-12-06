// Guest accounts: try Kaajkormo without signing up.
// A guest is a normal user marked isGuest. Everything a guest creates is deleted when they log out,
// and guests that never log out (the tab was just closed) are deleted when their 12 hours are over.
import { User, Note, Task, Event } from './models.js';
import { Goal, Habit, FocusSession, Reminder, Notification } from './models2.js';
import { Achievement, StickyNote } from './models3.js';

export const GUEST_HOURS = 12; // the same as a normal login token

// every collection that stores records against a user
const RECORDS = [Note, Task, Event, Goal, Habit, FocusSession, Reminder, Notification, Achievement, StickyNote];

// delete one guest and everything they made (never touches a real account)
export async function deleteGuest(userId) {
  const user = await User.findOne({ _id: userId, isGuest: true });
  if (!user) return false;
  await Promise.all(RECORDS.map((M) => M.deleteMany({ userId: user._id })));
  await User.deleteOne({ _id: user._id, isGuest: true });
  return true;
}

// delete every guest whose time is over
export async function deleteExpiredGuests() {
  const old = await User.find({ isGuest: true, guestExpiresAt: { $lte: new Date() } }).select('_id').lean();
  for (const g of old) await deleteGuest(g._id);
  return old.length;
}

// run the clean-up now and then every hour
export function startGuestCleanup() {
  const run = () => deleteExpiredGuests()
    .then((n) => n && console.log(`Deleted ${n} expired guest account(s)`))
    .catch((err) => console.warn('Guest clean-up:', err.message));
  run();
  setInterval(run, 60 * 60 * 1000).unref();
}

// at most a few new guest accounts per hour from one address, so nobody can fill the database
const recent = new Map(); // ip -> timestamps
export function guestAllowed(ip, limit = 10) {
  const now = Date.now(), hour = 60 * 60 * 1000;
  const list = (recent.get(ip) || []).filter((t) => now - t < hour);
  if (list.length >= limit) { recent.set(ip, list); return false; }
  list.push(now); recent.set(ip, list);
  if (recent.size > 5000) recent.clear(); // keep memory small
  return true;
}
