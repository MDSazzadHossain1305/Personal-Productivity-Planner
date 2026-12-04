// Pure functions for Productivity Analytics (no database here, so they are easy to test).
import { addDays, dayNumber, iso, parse } from './dates.js';
import { habitLoad, productivityScore } from './scoring.js';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const dayLabel = (s) => `${parse(s).getDate()} ${MONTHS[parse(s).getMonth()]}`;

export const PERIODS = { daily: 'day', weekly: 'week', monthly: 'month' };
const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

// first day of the week that contains date s
export function weekStart(s, weekStartsOn = 'sunday') {
  const day = parse(s).getDay(); // 0 = Sunday
  const back = weekStartsOn === 'monday' ? (day + 6) % 7 : day;
  return addDays(s, -back);
}

const monthBucket = (y, m) => {
  const first = new Date(y, m, 1);
  return { from: iso(first), to: iso(new Date(y, m + 1, 0)), label: `${MONTHS[first.getMonth()]} ${first.getFullYear()}` };
};

// Which month (daily, weekly) or year (monthly) to show, like a page of a calendar.
// anchor: "YYYY-MM" or "YYYY"; anything else, or a date in the future, means the one with today in it.
export function pageOf(period, today, anchor) {
  const t = parse(today);
  let y = t.getFullYear();
  let m = t.getMonth();
  const match = /^(\d{4})(?:-(\d{2}))?$/.exec(anchor || '');
  if (match) {
    const ay = Number(match[1]);
    const am = match[2] ? Number(match[2]) - 1 : 0;
    const inPast = ay < y || (ay === y && (period === 'monthly' || am <= m));
    if (inPast && ay >= 2000 && am >= 0 && am <= 11) {
      y = ay;
      if (period !== 'monthly') m = am;
    }
  }
  return period === 'monthly' ? { year: y } : { year: y, month: m };
}

// The bars of one calendar page, in order:
//   daily   -> every day of the month, from the 1st to the last day
//   weekly  -> every week that has a day in the month (calendar rows, so the first and last may include days of other months)
//   monthly -> the 12 months of the year, January to December
// Days after today are marked future: they are drawn empty and not counted.
export function makeBuckets(period, today, weekStartsOn = 'sunday', anchor) {
  const page = pageOf(period, today, anchor);
  const list = [];
  if (period === 'monthly') {
    for (let m = 0; m < 12; m += 1) list.push(monthBucket(page.year, m));
  } else {
    const first = iso(new Date(page.year, page.month, 1));
    const last = iso(new Date(page.year, page.month + 1, 0));
    if (period === 'weekly') {
      for (let from = weekStart(first, weekStartsOn); from <= last; from = addDays(from, 7)) {
        const to = addDays(from, 6);
        list.push({ from, to, label: `${dayLabel(from)} - ${dayLabel(to)}` });
      }
    } else {
      for (let d = first; d <= last; d = addDays(d, 1)) list.push({ from: d, to: d, label: dayLabel(d) });
    }
  }
  return list.map((b) => ({ ...b, future: b.from > today }));
}

// the page title, e.g. "December 2026" or "2026"
export const pageTitle = (period, today, anchor) => {
  const page = pageOf(period, today, anchor);
  return period === 'monthly' ? String(page.year) : `${MONTH_NAMES[page.month]} ${page.year}`;
};

// the day, week or month just before bucket b (used when b is the first bar of the page)
export function before(period, b) {
  if (period === 'monthly') {
    const f = parse(b.from);
    return monthBucket(f.getFullYear(), f.getMonth() - 1);
  }
  if (period === 'weekly') {
    const from = addDays(b.from, -7);
    const to = addDays(from, 6);
    return { from, to, label: `${dayLabel(from)} - ${dayLabel(to)}` };
  }
  const d = addDays(b.from, -1);
  return { from: d, to: d, label: dayLabel(d) };
}

// Everything the report needs before reading the data: the bars, which one is "now", and the one before it.
export function plan(period, today, weekStartsOn, anchor) {
  const buckets = makeBuckets(period, today, weekStartsOn, anchor);
  const isCurrent = buckets.some((b) => b.from <= today && b.to >= today);
  // the bar with today in it, or the last bar of a page in the past
  const focus = isCurrent ? buckets.findIndex((b) => b.from <= today && b.to >= today) : buckets.length - 1;
  const previous = focus > 0 ? buckets[focus - 1] : before(period, buckets[focus]);
  const from = previous.from < buckets[0].from ? previous.from : buckets[0].from;
  // the pages before and after, for the < and > buttons (no page after the one with today in it)
  const pg = pageOf(period, today, anchor);
  const t = parse(today);
  const key = (y, m) => (period === 'monthly' ? String(y) : `${y}-${String(m + 1).padStart(2, '0')}`);
  const step = (n) => (period === 'monthly' ? [pg.year + n, 0] : [new Date(pg.year, pg.month + n, 1).getFullYear(), new Date(pg.year, pg.month + n, 1).getMonth()]);
  const atToday = period === 'monthly' ? pg.year === t.getFullYear() : pg.year === t.getFullYear() && pg.month === t.getMonth();
  return {
    buckets, focus, previous, isCurrent, from, title: pageTitle(period, today, anchor),
    prevPage: key(...step(-1)), nextPage: atToday ? null : key(...step(1)),
  };
}

// data = { taskDates: ["YYYY-MM-DD"], focus: [{ date, minutes, completed }], habits: [{ frequency, created, completions }] }
export function summarise(bucket, data, settings, today) {
  const { from } = bucket;
  const to = bucket.to > today ? today : bucket.to; // do not count days that have not happened yet
  const inRange = (d) => d >= from && d <= to;
  const days = dayNumber(to) - dayNumber(from) + 1;

  const tasksCompleted = data.taskDates.filter(inRange).length;
  const sessions = data.focus.filter((f) => inRange(f.date));
  const focusMinutes = sessions.reduce((sum, f) => sum + f.minutes, 0);
  const focusSessions = sessions.filter((f) => f.completed).length;
  const habitCheckins = data.habits.reduce((sum, h) => sum + new Set(h.completions.filter(inRange)).size, 0);
  const load = habitLoad(data.habits, from, to);
  const { score } = productivityScore({ tasks: tasksCompleted, focusMinutes, ...load }, settings, days);

  return { ...bucket, days, tasksCompleted, focusMinutes, focusSessions, habitCheckins, score };
}

// percentage change from a to b; null when there is nothing to compare with
export const change = (a, b) => (a === 0 ? (b === 0 ? 0 : null) : Math.round(((b - a) / a) * 100));

export function buildReport(period, data, settings, today, anchor) {
  const p = plan(period, today, settings?.weekStartsOn, anchor);
  const buckets = p.buckets.map((b) => (b.future ? { ...b, days: 0, tasksCompleted: 0, focusMinutes: 0, focusSessions: 0, habitCheckins: 0, score: 0 } : summarise(b, data, settings, today)));
  const current = buckets[p.focus];
  const previous = summarise(p.previous, data, settings, today);
  const passed = buckets.filter((b) => !b.future); // never empty: the first bar of a page is never after today
  const metrics = ['score', 'tasksCompleted', 'focusMinutes', 'habitCheckins'];
  const totals = {};
  const changes = {};
  for (const m of metrics) {
    totals[m] = passed.reduce((sum, b) => sum + b[m], 0);
    changes[m] = change(previous[m], current[m]);
  }
  totals.score = Math.round(totals.score / passed.length); // for the score an average makes more sense than a sum
  const best = passed.reduce((top, b) => (b.score > top.score ? b : top), passed[0]);
  return {
    period, title: p.title, isCurrent: p.isCurrent, focus: p.focus, prevPage: p.prevPage, nextPage: p.nextPage,
    buckets, current, previous, changes, totals, best: { label: best.label, score: best.score },
  };
}
