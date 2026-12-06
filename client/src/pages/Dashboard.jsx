import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import api, { getError } from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { SunBurst, TimeHole } from '../components/Cosmos';
import SunClock from '../components/SunClock';
import { fireworks } from '../components/Motion';

// The Dashboard: the productivity score for today, this week or this month (picked in its drop-down),
// and below it how every part of the planner stands in that period, one card per feature.

const PERIODS = [
  { id: 'today', label: 'Today', word: 'today', unit: 'day' },
  { id: 'week', label: 'This week', word: 'this week', unit: 'week' },
  { id: 'month', label: 'This month', word: 'this month', unit: 'month' },
];

// the same drawings as the menu
const ICONS = {
  tasks: 'M9 11l3 3 8-8M20 12v7a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1h11',
  calendar: 'M7 3v3M17 3v3M4 9h16M5 5h14a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z',
  goals: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 17a5 5 0 1 0 0-10 5 5 0 0 0 0 10zM12 13a1 1 0 1 0 0-2 1 1 0 0 0 0 2z',
  habits: 'M17 2l4 4-4 4M3 11V9a3 3 0 0 1 3-3h15M7 22l-4-4 4-4M21 13v2a3 3 0 0 1-3 3H3',
  focus: 'M10 2h4M12 14l3-3M12 22a8 8 0 1 0 0-16 8 8 0 0 0 0 16z',
  reminders: 'M12 21a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM12 9v4l2 2M5 3 2 6M22 6l-3-3M6.4 18.7 4 21M17.6 18.7 20 21',
  notes: 'M6 3h9l5 5v12a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1zM14 3v6h6M8 13h8M8 17h5',
};

// every feature, in menu order; a card appears once the user has made something in it
const FEATURES = [
  { key: 'tasks', name: 'Tasks', to: '/tasks', first: 'Add a task', hint: 'What to do, and by when' },
  { key: 'events', name: 'Calendar', icon: 'calendar', to: '/calendar', first: 'Add an event', hint: 'Classes, meetings and plans' },
  { key: 'notes', name: 'Notes', to: '/notes', first: 'Write a note', hint: 'Thoughts and ideas, kept in order' },
  { key: 'focus', name: 'Focus', to: '/focus', first: 'Start a focus session', hint: 'Work in timed blocks with breaks' },
  { key: 'goals', name: 'Goals', to: '/goals', first: 'Set a goal', hint: 'Big aims, split into milestones' },
  { key: 'habits', name: 'Habits', to: '/habits', first: 'Start a habit', hint: 'Something to do every day or week' },
  { key: 'reminders', name: 'Reminders', to: '/reminders', first: 'Set a reminder', hint: 'A nudge at the right time' },
];

const greeting = () => {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
};

const scoreWord = (n, unit) => (n >= 80 ? `Great ${unit}` : n >= 50 ? 'On track' : n > 0 ? 'Getting started' : 'Nothing logged yet');

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
// "Today", "Tomorrow" or "Thu 10 Dec"
function when(date, today) {
  if (!date) return '';
  if (date === today) return 'Today';
  const [y, m, d] = date.split('-').map(Number);
  const day = new Date(y, m - 1, d);
  const [ty, tm, td] = today.split('-').map(Number);
  const diff = Math.round((day - new Date(ty, tm - 1, td)) / 86400000);
  if (diff === 1) return 'Tomorrow';
  if (diff === -1) return 'Yesterday';
  return `${DAYS[day.getDay()]} ${d} ${MONTHS[m - 1]}`;
}

function Icon({ d, className = 'h-5 w-5' }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d={d} />
    </svg>
  );
}

function Bar({ value, className = 'bg-brass' }) {
  const v = Math.max(0, Math.min(100, Math.round(value || 0)));
  return (
    <div className="h-1.5 w-full bg-base-300" role="progressbar" aria-valuenow={v} aria-valuemin={0} aria-valuemax={100}>
      <div className={`h-full ${className}`} style={{ width: `${v}%` }} />
    </div>
  );
}

// the score as a ring that fills up to 100
// the score ring; click it for fireworks (they also go off by themselves, once a day, for a score of 80+)
function Ring({ value }) {
  const r = 52;
  const c = 2 * Math.PI * r;
  useEffect(() => {
    if (value < 80) return;
    const key = `kk-fireworks-${new Date().toDateString()}`;
    try {
      if (localStorage.getItem(key)) return;
      localStorage.setItem(key, '1');
    } catch {
      return;
    }
    const id = setTimeout(fireworks, 1200);
    return () => clearTimeout(id);
  }, [value]);
  return (
    <div className="score-ring relative h-44 w-44 shrink-0 cursor-pointer" onClick={fireworks} title="Click for fireworks">
      <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90" aria-hidden="true">
        <circle cx="60" cy="60" r={r} fill="none" stroke="var(--color-base-300)" strokeWidth="8" />
        <circle cx="60" cy="60" r={r} fill="none" stroke="var(--color-brass)" strokeWidth="8" strokeLinecap="round"
          strokeDasharray={c} strokeDashoffset={c * (1 - Math.min(100, value) / 100)} style={{ transition: 'stroke-dashoffset 0.6s ease' }} />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="heading text-64">{value}</span>
        <span className="text-xs text-muted">out of 100</span>
      </div>
    </div>
  );
}

const TONES = { good: 'border-sage text-sage', warn: 'border-rose text-rose', idle: 'border-line text-muted' };
function Chip({ tone = 'idle', children }) {
  return <span className={`border px-2 py-0.5 text-[11px] uppercase tracking-wider ${TONES[tone]}`}>{children}</span>;
}

// one feature: a header that opens its page, the key number, a short status line and a few items
function Card({ icon, title, to, linkText, chip, value, valueLabel, meta, bar, children }) {
  return (
    <section className="panel flex flex-col border border-line bg-night/60 transition-colors hover:border-paper">
      <Link to={to} className="group flex items-center gap-3 border-b border-line px-5 py-3.5">
        <span className="text-brass"><Icon d={icon} /></span>
        <h3 className="flex-1 font-mono text-sm font-semibold uppercase tracking-wider text-paper">{title}</h3>
        {chip}
      </Link>
      <div className="flex flex-1 flex-col gap-3 px-5 py-4">
        <div className="flex items-baseline gap-2">
          <span className="heading text-48">{value}</span>
          <span className="text-sm text-muted">{valueLabel}</span>
        </div>
        {bar !== undefined && <Bar value={bar} />}
        {meta && <p className="text-xs leading-relaxed text-muted">{meta}</p>}
        <div className="flex-1 text-sm">{children}</div>
        <Link to={to} className="link self-start text-sm">{linkText} &rarr;</Link>
      </div>
    </section>
  );
}

function List({ items, empty }) {
  if (!items.length) return <p className="text-muted">{empty}</p>;
  return <ul className="divide-y divide-line border-y border-line">{items}</ul>;
}

function Row({ tag, tagClass = 'text-muted', title, titleClass = 'text-paper', side }) {
  return (
    <li className="flex items-baseline gap-3 py-2">
      {tag && <span className={`w-[4.5rem] shrink-0 text-[11px] uppercase tracking-wide ${tagClass}`}>{tag}</span>}
      <span className={`min-w-0 flex-1 truncate ${titleClass}`}>{title}</span>
      {side && <span className="shrink-0 text-xs tabular-nums text-faint">{side}</span>}
    </li>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const [params, setParams] = useSearchParams();
  const period = PERIODS.find((p) => p.id === params.get('show')) || PERIODS[0];
  const [cache, setCache] = useState({});
  const [error, setError] = useState('');
  const data = cache[period.id];

  useEffect(() => {
    let live = true;
    setError('');
    api
      .get('/dashboard', { params: { period: period.id } })
      .then((res) => live && setCache((c) => ({ ...c, [period.id]: res.data })))
      .catch((err) => live && setError(getError(err)));
    return () => { live = false; };
  }, [period.id]);

  const choose = (id) => setParams(id === 'today' ? {} : { show: id }, { replace: true });

  const longDate = new Date().toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  // "MD Sazzad Hossain" should be greeted as Sazzad, not MD
  const words = (user?.name || '').trim().split(/\s+/);
  const firstName = /^(md|mohammad|mst)\.?$/i.test(words[0]) && words[1] ? words[1] : words[0];

  // the newest data we have, so the page does not jump while another period loads
  const shown = data || cache.today || Object.values(cache)[0];
  const calm = user?.settings?.motion === 'calm';
  const day = user?.settings?.mode === 'day';

  return (
    <div className="space-y-10">
      {/* a banner with the gold black hole from the landing page, and the time */}
      <header className={`dash-hero relative overflow-hidden rounded-3xl border px-6 py-8 md:px-10 md:py-11 ${day ? 'day-hero border-paper/10' : 'chrome border-paper/10 bg-night'}`}>
        {day ? (
          <>
            {!calm && (
              <div className="pointer-events-none absolute inset-0 [mask-image:linear-gradient(90deg,transparent_10%,black_55%)]">
                <SunBurst at={{ x: 0.85, y: 0.5, r: 0.3 }} count={1400} />
              </div>
            )}
            <div className="pointer-events-none absolute right-[30%] top-1/2 hidden -translate-y-1/2 lg:block">
              <SunClock size={170} showTime={false} />
            </div>
          </>
        ) : calm ? null : (
          <div className="pointer-events-none absolute inset-0 [mask-image:linear-gradient(90deg,transparent_5%,black_50%)]">
            <TimeHole at={{ x: 0.76, y: 0.52, r: 0.2 }} count={1100} />
          </div>
        )}
        <div className="relative z-10">
          <p className="text-muted">{greeting()}{firstName ? `, ${firstName}` : ''}.</p>
          <h1 className="heading mt-1 text-64 md:text-80">Dashboard</h1>
          <p className="mt-2 text-sm text-muted">{longDate}. Your whole planner on one page.</p>
        </div>
        {!day && <LiveClock />}
      </header>

      {error && <p className="alert-error">{error}</p>}
      {!shown && !error && <p className="text-muted">Loading your dashboard...</p>}
      {shown && <Overview d={shown} period={period} loading={!data} choose={choose} />}
    </div>
  );
}

// the time, ticking, in the banner's corner
function LiveClock() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);
  return (
    <p className="absolute right-5 top-4 z-10 hidden font-mono text-[11px] uppercase tracking-[0.25em] text-muted sm:block md:right-8 md:top-6">
      local <span className="tabular-nums text-paper">{now.toLocaleTimeString('en-GB')}</span>
    </p>
  );
}

function PeriodPicker({ period, choose }) {
  return (
    <div>
      <label htmlFor="dash-period" className="label">Show</label>
      <select id="dash-period" className="input w-44" value={period.id} onChange={(e) => choose(e.target.value)}>
        {PERIODS.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}
      </select>
    </div>
  );
}

// a brand-new account: nothing to report yet, so show where to start
function Welcome() {
  return (
    <section className="card">
      <h2 className="heading text-40">Welcome to your dashboard</h2>
      <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">
        This page fills in as you use Kaajkormo. Add your first item to any feature and its status will appear here,
        together with your productivity score for today, this week and this month.
      </p>
      <div className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {FEATURES.map((f) => (
          <Link key={f.key} to={f.to} className="group flex items-start gap-3 border border-line p-4 transition-colors hover:border-paper">
            <span className="mt-0.5 text-brass"><Icon d={ICONS[f.icon || f.key]} /></span>
            <span>
              <span className="block font-mono text-sm font-semibold uppercase tracking-wider text-paper group-hover:text-brass">{f.first}</span>
              <span className="mt-1 block text-xs text-muted">{f.hint}</span>
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}

function Overview({ d, period, loading, choose }) {
  const { has, score, previous, targets, tasks, events, goals, habits, focus, reminders, notes } = d;
  if (!has.anything) return <Welcome />;
  const notStarted = FEATURES.filter((f) => !has[f.key]);
  const today = d.date;
  const word = period.word;
  const diff = score.score - previous.score;
  const pct = (a, b) => (b > 0 ? Math.round((a / b) * 100) : 0);

  const parts = [
    { name: 'Tasks', weight: 40, value: score.tasks, text: `${tasks.completed} of ${targets.tasks} done` },
    { name: 'Focus', weight: 30, value: score.focus, text: `${focus.minutes} of ${targets.focus} minutes` },
    score.habits === null
      ? { name: 'Daily habits', weight: 30, value: 0, text: 'No daily habits yet, so tasks and focus make up the score', off: true }
      : { name: 'Daily habits', weight: 30, value: score.habits, text: `${score.habits}% of check-ins made` },
  ];

  return (
    <div className={`space-y-10 transition-opacity ${loading ? 'opacity-60' : ''}`} aria-busy={loading}>
      {/* ---------- productivity score: shown once the user has made anything ---------- */}
      <section className="card">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-4">
          <div>
            <h2 className="heading text-40">Productivity score</h2>
            <p className="mt-1 text-sm text-muted">
              {period.label}, {d.range.label}
              {period.id !== 'today' && ` / scored on ${d.range.days} ${d.range.days === 1 ? 'day' : 'days'} so far`}
            </p>
          </div>
          <PeriodPicker period={period} choose={choose} />
        </div>

        <div className="mt-5 grid items-center gap-8 md:grid-cols-[auto_1fr]">
          <div className="flex flex-col items-center gap-2">
            <Ring value={score.score} />
            <p className="font-mono text-sm uppercase tracking-wider text-paper">{scoreWord(score.score, period.unit)}</p>
            <p className={`text-xs ${diff > 0 ? 'text-sage' : diff < 0 ? 'text-rose' : 'text-muted'}`}>
              {diff === 0 ? `Same as ${previous.label}` : `${diff > 0 ? '▲' : '▼'} ${Math.abs(diff)} from ${previous.label} (${previous.score})`}
            </p>
          </div>

          <div className="space-y-4">
            {parts.map((p) => (
              <div key={p.name}>
                <div className="mb-1.5 flex flex-wrap items-baseline justify-between gap-x-3 text-sm">
                  <span className="text-paper">{p.name} <span className="text-xs text-faint">/ {p.weight}% of the score</span></span>
                  <span className={p.off ? 'text-xs text-faint' : 'tabular-nums text-muted'}>{p.text}</span>
                </div>
                <Bar value={p.value} className={p.off ? 'bg-base-400' : 'bg-brass'} />
              </div>
            ))}
            <p className="text-xs leading-relaxed text-faint">
              Measured against your daily goals ({targets.tasks / d.range.days} tasks and {targets.focus / d.range.days} focus minutes a day), which you can change in <Link to="/settings" className="link">Settings</Link>.
              For the full history, open <Link to="/analytics" className="link">Analytics</Link>.
            </p>
            {!has.score && (
              <p className="border border-line px-3 py-2 text-xs text-muted">
                The score counts finished tasks, focus minutes and daily habits. <Link to="/tasks" className="link">Add a task</Link>, <Link to="/focus" className="link">start a focus session</Link> or <Link to="/habits" className="link">start a habit</Link> to begin.
              </p>
            )}
          </div>
        </div>
      </section>

      {/* ---------- status of every feature ---------- */}
      <section>
        <div className="mb-4 flex flex-wrap items-baseline justify-between gap-3">
          <h2 className="heading text-40">Status {word}</h2>
          <p className="text-sm text-muted">Click a card to open that page.</p>
        </div>

        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {has.tasks && <Card icon={ICONS.tasks} title="Tasks" to="/tasks" linkText="Open tasks"
            chip={tasks.overdue > 0 ? <Chip tone="warn">{tasks.overdue} overdue</Chip> : tasks.completed >= targets.tasks ? <Chip tone="good">Goal reached</Chip> : <Chip>{tasks.due} due</Chip>}
            value={tasks.completed} valueLabel={`done ${word}, of ${targets.tasks}`} bar={pct(tasks.completed, targets.tasks)}
            meta={`${tasks.due} still due ${word} / ${tasks.overdue} overdue / ${tasks.open} open in total`}>
            <List empty={`No tasks due ${word}.`} items={tasks.list.map((t) => (
              <Row key={t.id}
                tag={t.status === 'completed' ? 'Done' : t.overdue ? 'Overdue' : when(t.deadline, today)}
                tagClass={t.status === 'completed' ? 'text-sage' : t.overdue ? 'text-rose' : 'text-muted'}
                title={t.title} titleClass={t.status === 'completed' ? 'text-faint line-through' : 'text-paper'} side={t.priority} />
            ))} />
            {tasks.more > 0 && <p className="mt-2 text-xs text-faint">and {tasks.more} more</p>}
          </Card>}

          {has.events && <Card icon={ICONS.calendar} title="Calendar" to="/calendar" linkText="Open calendar"
            chip={events.upcoming.length ? <Chip tone="good">{events.upcoming.length} to come</Chip> : <Chip>{events.total ? 'All done' : 'Free'}</Chip>}
            value={events.total} valueLabel={`${events.total === 1 ? 'event' : 'events'} ${word}`}
            meta={`${events.done} finished / ${events.total - events.done} still to come`}>
            <List empty={`Nothing else scheduled ${word}.`} items={events.upcoming.map((e) => (
              <Row key={e.id} tag={when(e.date, today)} title={e.title} side={e.endTime ? `${e.startTime}-${e.endTime}` : e.startTime} />
            ))} />
            {events.next && <p className="mt-2 text-xs text-faint">Next after that: {events.next.title}, {when(events.next.date, today)} at {events.next.startTime}</p>}
          </Card>}

          {has.goals && <Card icon={ICONS.goals} title="Goals" to="/goals" linkText="Open goals"
            chip={goals.overdue > 0 ? <Chip tone="warn">{goals.overdue} past target</Chip> : goals.completed > 0 ? <Chip tone="good">{goals.completed} reached</Chip> : <Chip>{goals.active} active</Chip>}
            value={goals.active} valueLabel={goals.active === 1 ? 'active goal' : 'active goals'}
            meta={`${goals.milestonesTicked} ${goals.milestonesTicked === 1 ? 'milestone' : 'milestones'} ticked ${word} / ${goals.completed} reached / ${goals.dueInPeriod} with a target date ${word}`}>
            {goals.list.length === 0 ? <p className="text-muted">No active goals.</p> : (
              <ul className="space-y-3">
                {goals.list.map((g) => (
                  <li key={g.id}>
                    <div className="mb-1 flex items-baseline justify-between gap-3">
                      <span className="truncate text-paper">{g.title}</span>
                      <span className="shrink-0 text-xs tabular-nums text-muted">{g.milestonesDone}/{g.milestones} / {g.progress}%</span>
                    </div>
                    <Bar value={g.progress} />
                    {g.targetDate && <p className={`mt-1 text-xs ${g.overdue ? 'text-rose' : 'text-faint'}`}>Target {when(g.targetDate, today)}</p>}
                  </li>
                ))}
              </ul>
            )}
          </Card>}

          {has.habits && <Card icon={ICONS.habits} title="Habits" to="/habits" linkText="Open habits"
            chip={habits.total === 0 ? <Chip>None yet</Chip> : habits.due > 0 && habits.done >= habits.due ? <Chip tone="good">All done</Chip> : <Chip>{habits.due - habits.done} {period.id === 'today' ? 'open' : 'missed so far'}</Chip>}
            value={habits.total ? `${habits.done}/${habits.due}` : 0} valueLabel={`check-ins ${word}`} bar={habits.total ? pct(habits.done, habits.due) : undefined}
            meta={habits.total ? `${habits.doneNow} of ${habits.total} ${habits.total === 1 ? 'habit' : 'habits'} done for now (today, or this week for weekly ones)` : null}>
            <List empty="No habits yet." items={habits.list.map((h) => (
              <Row key={h.id}
                tag={period.id === 'today' ? (h.doneNow ? 'Done' : 'Open') : `${h.done} of ${h.due}`}
                tagClass={(period.id === 'today' ? h.doneNow : h.done >= h.due && h.due > 0) ? 'text-sage' : 'text-muted'}
                title={h.name} side={h.frequency} />
            ))} />
          </Card>}

          {has.focus && <Card icon={ICONS.focus} title="Focus" to="/focus" linkText={focus.minutes ? 'Open focus timer' : 'Start a focus session'}
            chip={focus.minutes >= focus.target ? <Chip tone="good">Goal reached</Chip> : <Chip>{focus.target - focus.minutes} min to go</Chip>}
            value={focus.minutes} valueLabel={`minutes ${word}, of ${focus.target}`} bar={pct(focus.minutes, focus.target)}
            meta={`${focus.sessions} ${focus.sessions === 1 ? 'session' : 'sessions'} finished / ${focus.stopped} stopped early`} />}

          {has.reminders && <Card icon={ICONS.reminders} title="Reminders" to="/reminders" linkText="Open reminders"
            chip={reminders.upcoming.length ? <Chip tone="good">{reminders.upcoming.length} to come</Chip> : <Chip>{reminders.total ? 'All gone off' : 'None'}</Chip>}
            value={reminders.total} valueLabel={`${reminders.total === 1 ? 'reminder' : 'reminders'} ${word}`}
            meta={`${reminders.done} already gone off / ${reminders.total - reminders.done} still to come`}>
            <List empty={`No more reminders ${word}.`} items={reminders.upcoming.map((x) => (
              <Row key={x.id} tag={when(x.date, today)} title={x.title} side={x.time} />
            ))} />
          </Card>}

          {has.notes && <Card icon={ICONS.notes} title="Notes" to="/notes" linkText="Open notes"
            chip={notes.added ? <Chip tone="good">{notes.added} new</Chip> : <Chip>{notes.pinned} pinned</Chip>}
            value={notes.total} valueLabel={notes.total === 1 ? 'note' : 'notes'}
            meta={`${notes.pinned} pinned / ${notes.added} added ${word}`}>
            <List empty="No notes yet." items={notes.latest.map((n) => (
              <Row key={n.id} tag={n.pinned ? 'Pinned' : 'Latest'} tagClass={n.pinned ? 'text-brass' : 'text-muted'} title={n.title} />
            ))} />
          </Card>}
        </div>

        {notStarted.length > 0 && (
          <div className="mt-6 flex flex-wrap items-center gap-2 border-t border-line pt-4 text-sm">
            <span className="mr-1 text-muted">Not started yet:</span>
            {notStarted.map((f) => (
              <Link key={f.key} to={f.to} className="inline-flex items-center gap-2 border border-line px-3 py-1.5 text-paper transition-colors hover:border-paper hover:text-brass">
                <Icon d={ICONS[f.icon || f.key]} className="h-4 w-4" /> {f.first}
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
