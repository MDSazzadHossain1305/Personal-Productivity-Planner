import { Notification } from './models2.js';

// the switch in Settings > Notifications for each kind of alert
const PREF = { reminder: 'reminders', task: 'tasks', event: 'events', goal: 'goals', habit: 'habits', focus: 'focus' };

// Saves one notification for a user, unless notifications (or this kind) are switched off.
// key: what the alert is about; the same key is never saved twice, so repeating a call is harmless.
export async function notify(user, { type, key, title, message = '' }) {
  const prefs = user?.settings || {};
  if (prefs.notificationsEnabled === false) return;
  if (prefs.notify?.[PREF[type]] === false) return;
  await Notification.updateOne(
    { userId: user._id, key },
    { $setOnInsert: { type, title, message, dismissed: false, read: false } },
    { upsert: true }
  );
}
