import { Router } from 'express';
import { Task, Event } from '../models.js';
import { Goal, Habit, Notification, Reminder } from '../models2.js';
import { requireAuth } from '../auth.js';
import { addDays, dayNumber, mondayOf, nowHHMM, parse, todayISO } from '../dates.js';
import { notify } from '../notify.js';

const router = Router();
router.use(requireAuth);

const minutes = (hhmm) => Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3, 5));

// Looks at the user's reminders, tasks, events, goals and habits and adds the alerts that are due
// now (Bangladesh time, see timezone.js). It runs each time the bell asks for news, about every
// 20 seconds while Kaajkormo is open. The unique "key" stops the same alert being added twice.
async function generate(user) {
  const userId = user._id;
  const today = todayISO();
  const tomorrow = addDays(today, 1);
  const now = nowHHMM();
  const nowMin = minutes(now);
  const found = [];
  const add = (type, key, title, message) => found.push({ type, key, title, message });

  const [reminders, tasks, events, goals, habits] = await Promise.all([
    Reminder.find({ userId, date: { $gte: addDays(today, -2), $lte: tomorrow } }),
    Task.find({ userId, status: { $ne: 'completed' }, deadline: { $ne: null, $lte: tomorrow } }),
    Event.find({ userId, date: { $in: [today, tomorrow] } }),
    Goal.find({ userId, archived: false, status: { $ne: 'completed' }, targetDate: { $nin: [null, ''], $lte: addDays(today, 7) } }),
    Habit.find({ userId, archived: false }),
  ]);

  // 1. reminders: 15 minutes before, and when the time comes
  for (const r of reminders) {
    if (r.date < today || (r.date === today && r.time <= now)) {
      add('reminder', `reminder:${r.id}:${r.date}:${r.time}`, r.title, r.note || `Reminder for ${r.date} at ${r.time}`);
    } else if (r.date === today && minutes(r.time) - nowMin <= 15) {
      add('reminder', `reminder-soon:${r.id}:${r.date}:${r.time}`, `Coming up: ${r.title}`, `In ${minutes(r.time) - nowMin} min, at ${r.time}`);
    }
  }

  // 2. tasks: overdue, due today, due tomorrow
  for (const t of tasks) {
    if (t.deadline < today) add('task', `task-overdue:${t.id}:${t.deadline}`, t.title, `Overdue: it was due on ${t.deadline}`);
    else if (t.deadline === today) add('task', `task:${t.id}:${t.deadline}`, t.title, 'Due today');
    else add('task', `task-tomorrow:${t.id}:${t.deadline}`, t.title, 'Due tomorrow');
  }

  // 3. events: tomorrow, today, and again 30 minutes before they start
  for (const e of events) {
    if (e.date === tomorrow) {
      add('event', `event-tomorrow:${e.id}:${e.date}`, e.title, `Tomorrow at ${e.startTime}`);
      continue;
    }
    if (e.endTime && e.endTime < now) continue; // already over
    add('event', `event:${e.id}:${e.date}`, e.title, `Today at ${e.startTime}`);
    const left = minutes(e.startTime) - nowMin;
    if (left <= 30 && left >= -5) add('event', `event-soon:${e.id}:${e.date}`, `Starting soon: ${e.title}`, left > 0 ? `In ${left} min, at ${e.startTime}` : `Started at ${e.startTime}`);
  }

  // 4. goals: target date passed, or within the next 7 days
  for (const g of goals) {
    if (g.targetDate < today) add('goal', `goal-overdue:${g.id}:${g.targetDate}`, g.title, `Target date ${g.targetDate} has passed`);
    else if (g.targetDate === today) add('goal', `goal:${g.id}:${g.targetDate}:0`, g.title, 'Target date is today');
    else {
      const days = dayNumber(g.targetDate) - dayNumber(today);
      // once a week ahead, once 3 days ahead, once the day before
      const step = days <= 1 ? 1 : days <= 3 ? 3 : 7;
      add('goal', `goal:${g.id}:${g.targetDate}:${step}`, g.title, `Target date in ${days} day${days === 1 ? '' : 's'} (${g.targetDate})`);
    }
  }

  // 5. habits: a daily habit not done by 12:00, again by 20:00; a weekly habit not done by Friday
  const week = mondayOf(today);
  const weekday = (parse(today).getDay() + 6) % 7; // 0 = Monday ... 6 = Sunday
  for (const h of habits) {
    if (h.frequency === 'weekly') {
      if (weekday >= 4 && !h.completions.some((d) => mondayOf(d) === week)) add('habit', `habit:${h.id}:${week}`, h.name, 'Not done yet this week');
    } else if (!h.completions.includes(today)) {
      if (now >= '12:00') add('habit', `habit:${h.id}:${today}`, h.name, 'Not done yet today');
      if (now >= '20:00') add('habit', `habit-late:${h.id}:${today}`, h.name, 'The day is nearly over: mark it done if you did it');
    }
  }

  await Promise.all(found.map((n) => notify(user, n)));
}

// GET /api/notifications -> the newest 100 that are not deleted, and how many are unread
router.get('/', async (req, res) => {
  await generate(req.user);
  const filter = { userId: req.user.id, dismissed: false };
  const [notifications, unread] = await Promise.all([
    Notification.find(filter).sort({ createdAt: -1 }).limit(100),
    Notification.countDocuments({ ...filter, read: { $ne: true } }),
  ]);
  res.json({ notifications, unread });
});

// POST /api/notifications/read -> mark all as read
router.post('/read', async (req, res) => {
  await Notification.updateMany({ userId: req.user.id, read: { $ne: true } }, { read: true });
  res.json({ message: 'All notifications marked as read' });
});

// DELETE /api/notifications   -> delete all
router.delete('/', async (req, res) => {
  await Notification.updateMany({ userId: req.user.id, dismissed: false }, { dismissed: true });
  res.json({ message: 'All notifications deleted' });
});

// DELETE /api/notifications/:id
router.delete('/:id', async (req, res) => {
  const n = await Notification.findOneAndUpdate({ _id: req.params.id, userId: req.user.id }, { dismissed: true });
  if (!n) return res.status(404).json({ message: 'Notification not found' });
  res.json({ message: 'Notification deleted' });
});

export default router;
