import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { getError } from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { ACCENTS } from '../components/Layout';

const NOTIFY = [
  ['reminders', 'Reminders', 'when a reminder reaches its date and time'],
  ['tasks', 'Tasks', 'when a task is due today or tomorrow'],
  ['events', 'Events', 'when an event is today or tomorrow'],
  ['goals', 'Goals', 'when a goal deadline is within 3 days'],
  ['habits', 'Habits', 'when a habit is still open in the evening'],
];

function Check({ label, hint, checked, onChange, disabled }) {
  return (
    <label className={`flex cursor-pointer items-start gap-3 ${disabled ? 'opacity-50' : ''}`}>
      <input type="checkbox" className="mt-1 h-4 w-4 accent-[var(--color-paper)]" checked={checked} disabled={disabled} onChange={(e) => onChange(e.target.checked)} />
      <span>
        <span className="block text-sm text-paper">{label}</span>
        {hint && <span className="block text-xs text-faint">{hint}</span>}
      </span>
    </label>
  );
}

// small drawings of the page, so the choices can be told apart at a glance
function Sketch({ kind }) {
  const box = <rect x="1" y="1" width="62" height="42" rx="2" fill="none" stroke="currentColor" strokeWidth="2" />;
  const lines = (x, y) => (
    <>
      <rect x={x} y={y} width="30" height="4" fill="currentColor" opacity="0.3" />
      <rect x={x} y={y + 8} width="22" height="4" fill="currentColor" opacity="0.3" />
    </>
  );
  const parts = {
    side: (<><rect x="4" y="4" width="16" height="36" fill="currentColor" opacity="0.55" />{lines(26, 10)}</>),
    top: (<><rect x="4" y="4" width="56" height="10" fill="currentColor" opacity="0.55" />{lines(8, 22)}</>),
    bar: (<><rect x="4" y="4" width="56" height="6" fill="currentColor" opacity="0.55" />{lines(8, 18)}</>),
    buttons: (<>{[6, 18, 30, 42].map((x) => <rect key={x} x={x} y="5" width="9" height="10" rx="1.5" fill="currentColor" opacity="0.55" />)}{lines(8, 24)}</>),
  };
  return (
    <svg viewBox="0 0 64 44" className="h-11 w-16 shrink-0" aria-hidden="true">
      {box}
      {parts[kind]}
    </svg>
  );
}

// a row of choices shown as cards; the chosen one is outlined in the accent colour
function Choices({ name, legend, hint, options, value, onChange, columns = 2 }) {
  return (
    <fieldset>
      <legend className="label">{legend}</legend>
      <div className={`grid gap-3 ${columns === 3 ? 'sm:grid-cols-3' : columns === 5 ? 'grid-cols-2 sm:grid-cols-5' : 'sm:grid-cols-2'}`}>
        {options.map((o) => {
          const chosen = value === o.value;
          return (
            <label
              key={o.value}
              className={`flex cursor-pointer items-center gap-3 border-2 p-3 ${chosen ? 'border-brass bg-brass/10 text-brass' : 'border-line text-muted hover:border-paper'}`}
            >
              <input type="radio" name={name} value={o.value} checked={chosen} onChange={() => onChange(o.value)} className="h-4 w-4 shrink-0 accent-[var(--color-brass)]" />
              {o.visual}
              <span className="min-w-0">
                <span className="block text-sm text-paper">{o.label}</span>
                {o.hint && <span className="block text-xs text-faint">{o.hint}</span>}
              </span>
            </label>
          );
        })}
      </div>
      {hint && <p className="mt-2 text-xs text-faint">{hint}</p>}
    </fieldset>
  );
}

const ACCENT_NAMES = { gold: 'Gold', green: 'Green', blue: 'Blue', rose: 'Rose', purple: 'Purple' };

function NumberField({ id, label, hint, value, min, max, onChange }) {
  return (
    <div>
      <label className="label" htmlFor={id}>{label}</label>
      <input id={id} className="input" type="number" min={min} max={max} value={value} onChange={(e) => onChange(e.target.value)} required />
      <p className="mt-1 text-xs text-faint">{hint}</p>
    </div>
  );
}

export default function Settings() {
  const { setUser } = useAuth();
  const [form, setForm] = useState(null);
  const [msg, setMsg] = useState(null); // { type, text }
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api
      .get('/settings')
      .then(({ data }) => setForm(data.settings))
      .catch((err) => setMsg({ type: 'error', text: getError(err) }));
  }, []);

  const set = (key) => (value) => setForm({ ...form, [key]: value });
  const setNotify = (key) => (value) => setForm({ ...form, notify: { ...form.notify, [key]: value } });

  const save = async (e) => {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    try {
      const { data } = await api.put('/settings', {
        ...form,
        dailyTaskGoal: Number(form.dailyTaskGoal),
        dailyFocusGoal: Number(form.dailyFocusGoal),
        focusMinutes: Number(form.focusMinutes),
        breakMinutes: Number(form.breakMinutes),
      });
      setForm(data.settings);
      // the menu reads the settings from the signed-in user, so it moves as soon as this is saved
      setUser((u) => (u ? { ...u, settings: data.settings } : u));
      // the Focus page reads its durations from this browser, so keep them in step
      localStorage.setItem('focusSettings', JSON.stringify({ focus: data.settings.focusMinutes, brk: data.settings.breakMinutes, sound: data.settings.timerSound }));
      setMsg({ type: 'ok', text: 'Settings saved' });
    } catch (err) {
      setMsg({ type: 'error', text: getError(err) });
    } finally {
      setBusy(false);
    }
  };

  if (!form) return msg ? <p className="alert-error">{msg.text}</p> : <p className="text-muted">Loading settings...</p>;

  return (
    <form onSubmit={save} className="mx-auto max-w-3xl space-y-6">
      <h1 className="page-title">Settings</h1>
      {msg && <p className={msg.type === 'ok' ? 'alert-ok' : 'alert-error'}>{msg.text}</p>}

      <section className="card space-y-4">
        <h2 className="heading text-32">Notifications</h2>
        <Check label="Show notifications" hint="Switch every alert on the Reminders page on or off" checked={form.notificationsEnabled} onChange={set('notificationsEnabled')} />
        <div className="space-y-3 border-l-2 border-line pl-4">
          {NOTIFY.map(([key, label, hint]) => (
            <Check key={key} label={label} hint={hint} checked={form.notify[key]} disabled={!form.notificationsEnabled} onChange={setNotify(key)} />
          ))}
        </div>
      </section>

      <section className="card space-y-4">
        <h2 className="heading text-32">Daily productivity goals</h2>
        <p className="text-sm text-muted">The productivity score on the Today page and in Analytics is measured against these two numbers.</p>
        <div className="grid gap-4 sm:grid-cols-2">
          <NumberField id="dailyTaskGoal" label="Tasks per day" hint="1 to 50" min={1} max={50} value={form.dailyTaskGoal} onChange={set('dailyTaskGoal')} />
          <NumberField id="dailyFocusGoal" label="Focus minutes per day" hint="5 to 720" min={5} max={720} value={form.dailyFocusGoal} onChange={set('dailyFocusGoal')} />
        </div>
      </section>

      <section className="card space-y-4">
        <h2 className="heading text-32">Pomodoro timer</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <NumberField id="focusMinutes" label="Focus duration (minutes)" hint="1 to 180" min={1} max={180} value={form.focusMinutes} onChange={set('focusMinutes')} />
          <NumberField id="breakMinutes" label="Break duration (minutes)" hint="1 to 60" min={1} max={60} value={form.breakMinutes} onChange={set('breakMinutes')} />
        </div>
        <Check label="Play a beep when a session ends" checked={form.timerSound} onChange={set('timerSound')} />
      </section>

      <section className="card space-y-6">
        <div>
          <h2 className="heading text-32">Appearance</h2>
          <p className="mt-1 text-sm text-muted">Changes show after Save settings, on every device you log in on. On a phone the menu always opens from the Menu button.</p>
        </div>

        <Choices
          name="menuPosition" legend="Menu position" value={form.menuPosition || 'side'} onChange={set('menuPosition')}
          options={[
            { value: 'side', label: 'Side', hint: 'A column on the left', visual: <Sketch kind="side" /> },
            { value: 'top', label: 'Top', hint: 'Across the top of the page', visual: <Sketch kind="top" /> },
          ]}
        />

        {(form.menuPosition || 'side') === 'top' && (
          <Choices
            name="topMenuStyle" legend="Top menu style" value={form.topMenuStyle || 'bar'} onChange={set('topMenuStyle')}
            options={[
              { value: 'bar', label: 'Slim bar', hint: 'One thin line that stays at the top', visual: <Sketch kind="bar" /> },
              { value: 'buttons', label: 'Big buttons', hint: 'A row of 3D buttons', visual: <Sketch kind="buttons" /> },
            ]}
          />
        )}

        <Choices
          name="menuLabels" legend="Menu labels" value={form.menuLabels || 'both'} onChange={set('menuLabels')} columns={3}
          hint="In the slim bar, small windows show icons only, so the bar stays on one line."
          options={[
            { value: 'both', label: 'Icons and names' },
            { value: 'names', label: 'Names only' },
            { value: 'icons', label: 'Icons only', hint: 'The name shows when you point at an icon' },
          ]}
        />

        <Choices
          name="accent" legend="Accent colour" value={form.accent || 'gold'} onChange={set('accent')} columns={5}
          hint="Used for the current page, the main buttons and the highlights."
          options={Object.keys(ACCENTS).map((key) => ({
            value: key,
            label: ACCENT_NAMES[key],
            visual: <span className="h-6 w-6 shrink-0 rounded-full border border-line" style={{ background: ACCENTS[key][0] }} aria-hidden="true" />,
          }))}
        />

        <Choices
          name="textSize" legend="Text size" value={form.textSize || 'normal'} onChange={set('textSize')} columns={3}
          options={[
            { value: 'normal', label: 'Normal', visual: <span className="w-8 shrink-0 text-center font-mono text-sm text-paper" aria-hidden="true">Aa</span> },
            { value: 'large', label: 'Large', visual: <span className="w-8 shrink-0 text-center font-mono text-base text-paper" aria-hidden="true">Aa</span> },
            { value: 'xlarge', label: 'Extra large', visual: <span className="w-8 shrink-0 text-center font-mono text-lg text-paper" aria-hidden="true">Aa</span> },
          ]}
        />
      </section>

      <section className="card space-y-4">
        <h2 className="heading text-32">Other preferences</h2>
        <div className="max-w-xs">
          <label className="label" htmlFor="weekStartsOn">Week starts on</label>
          <select id="weekStartsOn" className="input" value={form.weekStartsOn} onChange={(e) => set('weekStartsOn')(e.target.value)}>
            <option value="sunday">Sunday</option>
            <option value="monday">Monday</option>
          </select>
          <p className="mt-1 text-xs text-faint">Used by the weekly view in Analytics.</p>
        </div>
      </section>

      <div className="flex flex-wrap items-center gap-3">
        <button className="btn-primary" disabled={busy}>{busy ? 'Saving...' : 'Save settings'}</button>
      </div>

      <section className="card space-y-3">
        <h2 className="heading text-32">Profile and password</h2>
        <p className="text-sm text-muted">Your name, phone, bio and password are changed on the Profile page.</p>
        <Link to="/profile" className="btn-ghost">Open profile</Link>
      </section>
    </form>
  );
}
