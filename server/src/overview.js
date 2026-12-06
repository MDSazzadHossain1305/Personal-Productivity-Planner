// Pure functions for the Dashboard (no database here, so they are easy to test).
// The Dashboard shows one period at a time, chosen in the Productivity score box:
//   today  -> today
//   week   -> this week (first day from Settings: Sunday or Monday)
//   month  -> this month
// Days after today are part of the period (tasks and events can be due then) but are
// not counted in the score: a week is scored only on the days that have happened.
import { addDays, dayNumber, iso, mondayOf, parse } from './dates.js';
import { weekStart } from './analytics.js';
import { habitLoad, productivityScore } from './scoring.js';

export const PERIODS = ['today', 'week', 'month'];
const PRIORITY = { high: 0, medium: 1, low: 2 };
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const FULL = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const dm = (s) => `${parse(s).getDate()} ${MONTHS[parse(s).getMonth()]}`;

// the dates of a period and of the one before it
export function rangeOf(period, today, weekStartsOn = 'sunday') {
  let from;
  let to;
  let prev;
  let label;
  let prevLabel;
  if (period === 'week') {
    from = weekStart(today, weekStartsOn);
    to = addDays(from, 6);
    prev = { from: addDays(from, -7), to: addDays(from, -1) };
    label = `${dm(from)} - ${dm(to)}`;
    prevLabel = 'last week';
  } else if (period === 'month') {
    const t = parse(today);
    from = iso(new Date(t.getFullYear(), t.getMonth(), 1));
    to = iso(new Date(t.getFullYear(), t.getMonth() + 1, 0));
    prev = { from: iso(new Date(t.getFullYear(), t.getMonth() - 1, 1)), to: addDays(from, -1) };
    label = `${FULL[t.getMonth()]} ${t.getFullYear()}`;
    prevLabel = 'last month';
  } else {
    from = today;
    to = today;
    prev = { from: addDays(today, -1), to: addDays(today, -1) };
    label = dm(today);
    prevLabel = 'yesterday';
  }
  const counted = to > today ? today : to; // the last day that has happened
  return { period: PERIODS.includes(period) ? period : 'today', from, to, counted, days: dayNumber(counted) - dayNumber(from) + 1, label, prev: { ...prev, label: prevLabel } };
}

// the score for the days from..to, from the user's tasks, focus sessions and habits
export function scoreFor(from, to, data, settings) {
  const inRange = (d) => d >= from && d <= to;
  const days = dayNumber(to) - dayNumber(from) + 1;
  const tasks = data.tasks.filter((t) => t.status === 'completed' && t.completedAt && inRange(t.completedAt)).length;
  const focusMinutes = data.focus.filter((f) => inRange(f.date)).reduce((sum, f) => sum + f.minutes, 0);
  const load = habitLoad(data.habits, from, to);
  return { ...productivityScore({ tasks, focusMinutes, ...load }, settings, days), done: { tasks, focusMinutes, ...load }, days };
}

// weeks (Monday to Sunday, as on the Habits page) that have a day between from and to
const weeksBetween = (from, to) => {
  const list = [];
  for (let w = mondayOf(from); w <= to; w = addDays(w, 7)) list.push(w);
  return list;
};

// data = {
//   tasks:     [{ id, title, priority, status, deadline, completedAt: "YYYY-MM-DD" | null }]
//   events:    [{ id, title, date, startTime, endTime }]   (from the start of the period on)
//   goals:     [{ id, title, status, targetDate, completedAt, milestones: [{ done, doneAt }] }] (not archived)
//   habits:    [{ id, name, frequency, created, completions }]  (not archived)
//   focus:     [{ date, minutes, completed }]
//   reminders: [{ id, title, date, time }]
//   notes:     [{ id, title, isPinned, created, updated }]  (not archived)
//   awards:    { streaks, achievements } from achievements.js (buildMetrics and evaluate), unlockedAt as "YYYY-MM-DD"
//   exists:    { events, focus, reminders }  true when the user has ever made one (the lists above cover only the period)
// }
// A feature appears on the Dashboard only once the user has made something in it: `has` says which.
export function buildOverview(period, data, settings, today, now) {
  const r = rangeOf(period, today, settings?.weekStartsOn);
  const inRange = (d) => Boolean(d) && d >= r.from && d <= r.to;
  const happened = (d) => Boolean(d) && d >= r.from && d <= r.counted;
  const isPast = (date, time) => date < today || (date === today && time < now);

  // ---- score: this period (days so far) and the one before ----
  const score = scoreFor(r.from, r.counted, data, settings);
  const before = scoreFor(r.prev.from, r.prev.to, data, settings);
  const targets = { tasks: (settings?.dailyTaskGoal || 3) * r.days, focus: (settings?.dailyFocusGoal || 50) * r.days };

  // ---- tasks ----
  const open = data.tasks.filter((t) => t.status !== 'completed');
  const overdue = open.filter((t) => t.deadline && t.deadline < today);
  const dueOpen = open.filter((t) => inRange(t.deadline) && t.deadline >= today);
  const completed = data.tasks.filter((t) => t.status === 'completed' && happened(t.completedAt));
  const taskList = [...overdue, ...dueOpen]
    .sort((a, b) => (a.deadline < b.deadline ? -1 : a.deadline > b.deadline ? 1 : PRIORITY[a.priority] - PRIORITY[b.priority]))
    .concat(completed)
    .map((t) => ({ id: t.id, title: t.title, priority: t.priority, status: t.status, deadline: t.deadline, overdue: t.status !== 'completed' && Boolean(t.deadline) && t.deadline < today }));

  // ---- calendar events ----
  const evs = data.events.filter((e) => inRange(e.date)).sort((a, b) => (a.date + a.startTime < b.date + b.startTime ? -1 : 1));
  const finished = (e) => isPast(e.date, e.endTime || e.startTime);
  const upcoming = evs.filter((e) => !finished(e));
  const after = data.events.filter((e) => e.date > r.to).sort((a, b) => (a.date + a.startTime < b.date + b.startTime ? -1 : 1))[0] || null;
  const ev = (e) => ({ id: e.id, title: e.title, date: e.date, startTime: e.startTime, endTime: e.endTime });

  // ---- goals ----
  const activeGoals = data.goals.filter((g) => g.status !== 'completed');
  const goalList = activeGoals
    .map((g) => {
      const done = g.milestones.filter((m) => m.done).length;
      return {
        id: g.id, title: g.title, targetDate: g.targetDate, status: g.status, milestones: g.milestones.length, milestonesDone: done,
        progress: g.milestones.length ? Math.round((done / g.milestones.length) * 100) : 0,
        overdue: Boolean(g.targetDate) && g.targetDate < today,
      };
    })
    .sort((a, b) => ((a.targetDate || '9999') < (b.targetDate || '9999') ? -1 : 1));
  const milestonesTicked = data.goals.reduce((sum, g) => sum + g.milestones.filter((m) => m.done && happened(m.doneAt)).length, 0);

  // ---- habits: check-ins made out of the ones possible in the period so far ----
  const habitList = data.habits.map((h) => {
    const first = [h.created, ...h.completions].sort()[0];
    const start = first > r.from ? first : r.from;
    const days = new Set(h.completions.filter(happened));
    let due = 0;
    let done = 0;
    if (h.frequency === 'weekly') {
      const weeks = start <= r.counted ? weeksBetween(start, r.counted) : [];
      due = weeks.length;
      // a weekly habit is done for its whole week once it is ticked on any day of that week
      done = weeks.filter((w) => h.completions.some((d) => mondayOf(d) === w && d <= r.counted)).length;
    } else {
      due = start <= r.counted ? dayNumber(r.counted) - dayNumber(start) + 1 : 0;
      done = days.size;
    }
    const doneNow = h.frequency === 'weekly' ? h.completions.some((d) => mondayOf(d) === mondayOf(today)) : h.completions.includes(today);
    return { id: h.id, name: h.name, frequency: h.frequency, done: Math.min(done, due), due, doneNow };
  });

  // ---- focus ----
  const sessions = data.focus.filter((f) => happened(f.date));

  // ---- reminders ----
  const rems = data.reminders.filter((x) => inRange(x.date)).sort((a, b) => (a.date + a.time < b.date + b.time ? -1 : 1));
  const remUpcoming = rems.filter((x) => !isPast(x.date, x.time));

  // ---- notes ----
  const notes = [...data.notes].sort((a, b) => (a.updated < b.updated ? 1 : -1));

  // ---- streaks and awards ----
  const list = data.awards?.achievements || [];
  const unlocked = list.filter((a) => a.unlocked);
  const ratio = (a) => a.progress / a.target;
  const next = list.filter((a) => !a.unlocked).sort((a, b) => ratio(b) - ratio(a) || a.target - b.target)[0] || null;
  const latest = unlocked.filter((a) => a.unlockedAt).sort((a, b) => (a.unlockedAt < b.unlockedAt ? 1 : -1))[0] || null;
  const streaks = data.awards?.streaks || { tasks: { current: 0, best: 0 }, focus: { current: 0, best: 0 }, habits: { current: 0, best: 0 } };

  const has = {
    tasks: data.tasks.length > 0,
    events: Boolean(data.exists?.events) || data.events.length > 0,
    goals: data.goals.length > 0,
    habits: data.habits.length > 0,
    focus: Boolean(data.exists?.focus) || data.focus.length > 0,
    reminders: Boolean(data.exists?.reminders) || data.reminders.length > 0,
    notes: data.notes.length > 0,
    awards: unlocked.length > 0,
  };
  has.score = has.tasks || has.focus || has.habits; // the score is made of these three
  has.anything = Object.values(has).some(Boolean);

  return {
    period: r.period,
    has,
    date: today,
    range: { from: r.from, to: r.to, counted: r.counted, days: r.days, label: r.label },
    score: { score: score.score, tasks: score.tasks, focus: score.focus, habits: score.habits },
    previous: { label: r.prev.label, score: before.score },
    targets,
    tasks: {
      completed: completed.length,
      due: dueOpen.length,
      overdue: overdue.length,
      open: open.length,
      list: taskList.slice(0, 5),
      more: Math.max(0, taskList.length - 5),
    },
    events: { total: evs.length, done: evs.length - upcoming.length, upcoming: upcoming.slice(0, 4).map(ev), next: after && ev(after) },
    goals: {
      active: activeGoals.length,
      completed: data.goals.filter((g) => g.status === 'completed' && happened(g.completedAt)).length,
      dueInPeriod: activeGoals.filter((g) => inRange(g.targetDate)).length,
      overdue: goalList.filter((g) => g.overdue).length,
      milestonesTicked,
      list: goalList.slice(0, 3),
    },
    habits: {
      total: habitList.length,
      done: habitList.reduce((s, h) => s + h.done, 0),
      due: habitList.reduce((s, h) => s + h.due, 0),
      doneNow: habitList.filter((h) => h.doneNow).length,
      list: habitList.slice(0, 4),
    },
    focus: {
      minutes: sessions.reduce((s, f) => s + f.minutes, 0),
      target: targets.focus,
      sessions: sessions.filter((f) => f.completed).length,
      stopped: sessions.filter((f) => !f.completed).length,
    },
    reminders: { total: rems.length, done: rems.length - remUpcoming.length, upcoming: remUpcoming.slice(0, 4).map((x) => ({ id: x.id, title: x.title, date: x.date, time: x.time })) },
    notes: {
      total: notes.length,
      pinned: notes.filter((n) => n.isPinned).length,
      added: notes.filter((n) => happened(n.created)).length,
      latest: notes.slice(0, 3).map((n) => ({ id: n.id, title: n.title || 'Untitled', pinned: n.isPinned })),
    },
    awards: {
      streaks,
      unlocked: unlocked.length,
      total: list.length,
      inPeriod: unlocked.filter((a) => happened(a.unlockedAt)).length,
      latest: latest && { title: latest.title, description: latest.description, date: latest.unlockedAt },
      next: next && { title: next.title, description: next.description, progress: next.progress, target: next.target },
    },
  };
}
