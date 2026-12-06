import { Router } from 'express';
import { Event, Note, Task } from '../models.js';
import { FocusSession, Goal, Habit, Reminder } from '../models2.js';
import { requireAuth } from '../auth.js';
import { iso, nowHHMM, todayISO } from '../dates.js';
import { PERIODS, buildOverview, rangeOf } from '../overview.js';

const router = Router();
router.use(requireAuth);

// GET /api/dashboard?period=today|week|month (default today)
// -> everything the Dashboard shows, in one request: the productivity score for the period and the one
//    before it, and how tasks, calendar events, goals, habits, focus, reminders and notes stand in it.
router.get('/', async (req, res) => {
  const userId = req.user.id;
  const today = todayISO();
  const settings = req.user.settings;
  const period = PERIODS.includes(req.query.period) ? req.query.period : 'today';
  const r = rangeOf(period, today, settings?.weekStartsOn);

  const [tasks, events, goals, habits, focus, reminders, notes, anyEvent, anyFocus, anyReminder] = await Promise.all([
    Task.find({ userId }).select('title priority status deadline completedAt'),
    Event.find({ userId, date: { $gte: r.from } }).sort({ date: 1, startTime: 1 }).limit(200).select('title date startTime endTime'),
    Goal.find({ userId, archived: false }).select('title status targetDate completedAt milestones'),
    Habit.find({ userId, archived: false }).sort({ createdAt: 1 }).select('name frequency completions createdAt'),
    FocusSession.find({ userId, date: { $gte: r.prev.from } }).select('date actualMinutes completed'),
    Reminder.find({ userId, date: { $gte: r.from, $lte: r.to } }).select('title date time'),
    Note.find({ userId, isArchived: false }).select('title isPinned createdAt updatedAt'),
    // has the user ever made one? (a feature shows on the Dashboard only after its first item)
    Event.exists({ userId }),
    FocusSession.exists({ userId }),
    Reminder.exists({ userId }),
  ]);

  const day = (d) => (d ? iso(d) : null);
  const data = {
    tasks: tasks.map((t) => ({ id: t.id, title: t.title, priority: t.priority, status: t.status, deadline: t.deadline, completedAt: day(t.completedAt) })),
    events: events.map((e) => ({ id: e.id, title: e.title, date: e.date, startTime: e.startTime, endTime: e.endTime })),
    goals: goals.map((g) => ({
      id: g.id, title: g.title, status: g.status, targetDate: g.targetDate, completedAt: day(g.completedAt),
      milestones: g.milestones.map((m) => ({ done: m.done, doneAt: day(m.doneAt) })),
    })),
    habits: habits.map((h) => ({ id: h.id, name: h.name, frequency: h.frequency, created: iso(h.createdAt), completions: h.completions })),
    focus: focus.map((f) => ({ date: f.date, minutes: f.actualMinutes, completed: f.completed })),
    reminders: reminders.map((x) => ({ id: x.id, title: x.title, date: x.date, time: x.time })),
    // very old notes may have no dates: treat them as old
    notes: notes.map((n) => ({ id: n.id, title: n.title, isPinned: n.isPinned, created: n.createdAt ? iso(n.createdAt) : '2000-01-01', updated: (n.updatedAt || n.createdAt || new Date(0)).toISOString() })),
  };
  data.exists = { events: Boolean(anyEvent), focus: Boolean(anyFocus), reminders: Boolean(anyReminder) };

  res.json(buildOverview(period, data, settings, today, nowHHMM()));
});

export default router;
