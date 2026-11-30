import { notify } from './notify.js';

// Turns what the user just did into a notification, straight away:
// a new task, event, goal, habit or reminder, a finished task, goal, milestone or focus
// session, a habit marked done and habit streaks. It watches the answer of every successful
// save, so the feature routes need no changes. A failed notification never breaks the save.
const STREAKS = [3, 7, 14, 21, 30, 50, 100];
const fmt = (date, time) => (time ? `${date} at ${time}` : date);

function alertsFor(method, path, body) {
  const out = [];
  const add = (type, key, title, message) => out.push({ type, key, title, message });

  if (path.startsWith('/api/tasks') && body.task) {
    const t = body.task;
    if (method === 'POST') add('task', `new-task:${t.id}`, `New task: ${t.title}`, t.deadline ? `Due ${t.deadline}` : 'No deadline set');
    if (t.status === 'completed') add('task', `task-done:${t.id}`, `Task completed: ${t.title}`, 'Well done!');
  }
  if (path.startsWith('/api/events') && body.event && method === 'POST') {
    const e = body.event;
    add('event', `new-event:${e.id}`, `New event: ${e.title}`, fmt(e.date, e.startTime));
  }
  if (path.startsWith('/api/goals') && body.goal) {
    const g = body.goal;
    if (method === 'POST' && !path.includes('/milestones')) {
      add('goal', `new-goal:${g.id}`, `New goal: ${g.title}`, g.targetDate ? `Target date ${g.targetDate}` : 'No target date');
    }
    for (const m of g.milestones || []) {
      if (m.done) add('goal', `milestone-done:${m.id || m._id}`, `Milestone done: ${m.title}`, `${g.title} is now ${g.progress}% complete`);
    }
    if (g.status === 'completed') add('goal', `goal-done:${g.id}`, `Goal completed: ${g.title}`, 'Congratulations, you reached your goal!');
  }
  if (path.startsWith('/api/habits') && body.habit) {
    const h = body.habit;
    if (method === 'POST' && !path.endsWith('/complete')) add('habit', `new-habit:${h.id}`, `New habit: ${h.name}`, `${h.frequency === 'weekly' ? 'Weekly' : 'Daily'} habit added`);
    if (path.endsWith('/complete') && h.doneNow) {
      const today = h.history?.[h.history.length - 1]?.date || '';
      add('habit', `habit-done:${h.id}:${today}`, `Habit done: ${h.name}`, `Current streak: ${h.streak} ${h.frequency === 'weekly' ? 'week' : 'day'}${h.streak === 1 ? '' : 's'}`);
      if (STREAKS.includes(h.streak)) add('habit', `habit-streak:${h.id}:${h.streak}:${today}`, `${h.streak}-${h.frequency === 'weekly' ? 'week' : 'day'} streak: ${h.name}`, 'Keep it going!');
    }
  }
  if (path.startsWith('/api/reminders') && body.reminder) {
    const r = body.reminder;
    add('reminder', `reminder-set:${r.id}:${r.date}:${r.time}`, `Reminder set: ${r.title}`, `You will be reminded on ${fmt(r.date, r.time)}`);
  }
  if (path.startsWith('/api/focus') && body.session && method === 'POST') {
    const s = body.session;
    add('focus', `focus:${s.id}`, s.completed ? 'Focus session completed' : 'Focus session stopped early', `${s.actualMinutes} min focused${s.label ? ` on ${s.label}` : ''}`);
  }
  return out;
}

export function activityAlerts(req, res, next) {
  if (!['POST', 'PUT', 'PATCH'].includes(req.method)) return next();
  const send = res.json.bind(res);
  res.json = (body) => {
    if (res.statusCode >= 300 || !req.user || !body || typeof body !== 'object') return send(body);
    // save the notifications first, so the bell finds them as soon as the page asks
    const path = req.originalUrl.split('?')[0];
    Promise.all(alertsFor(req.method, path, body).map((a) => notify(req.user, a)))
      .catch((err) => console.warn('Notification not saved:', err.message))
      .finally(() => send(body));
    return res;
  };
  next();
}
