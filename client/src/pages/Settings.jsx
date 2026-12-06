import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { getError } from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { ACCENTS } from '../components/Layout';

// The Settings page: a list of sections on the left, and on the right one panel per section
// made of rows - what the setting is on the left, its control on the right.
// A bar at the bottom appears as soon as something is changed, with Discard and Save.

const NOTIFY = [
  ['reminders', 'Reminders', '15 minutes before and at the time, and when one is set'],
  ['tasks', 'Tasks', 'New, done, due tomorrow, due today and overdue'],
  ['events', 'Events', 'New, tomorrow, today and 30 minutes before it starts'],
  ['goals', 'Goals', 'New, milestones done, goal reached, target date close or passed'],
  ['habits', 'Habits', 'Done, streaks, and still open at 12:00 and 20:00 (weekly: from Friday)'],
  ['focus', 'Focus sessions', 'When a focus session is finished or stopped early'],
];

const SECTIONS = [
  ['notifications', 'Notifications', 'M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9M13.7 21a2 2 0 0 1-3.4 0'],
  ['goals', 'Daily goals', 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM12 12h.01'],
  ['timer', 'Focus timer', 'M12 21a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM12 9v4l2 2M9 2h6'],
  ['appearance', 'Appearance', 'M12 21a9 9 0 1 1 9-9c0 2-1.5 3-3 3h-2a2 2 0 0 0-1 3.7A1.6 1.6 0 0 1 12 21zM7.5 10.5h.01M12 7.5h.01M16.5 10.5h.01'],
  ['general', 'General', 'M8 2v4M16 2v4M3 10h18M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z'],
];

const ACCENT_NAMES = { gold: 'Gold', green: 'Green', blue: 'Blue', rose: 'Rose', purple: 'Purple' };


function Icon({ d, className = 'h-4 w-4' }) {
  return (
    <svg viewBox="0 0 24 24" className={`${className} shrink-0`} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={d} />
    </svg>
  );
}

// one panel: a title, one line about it, then its rows
function Panel({ id, title, intro, children }) {
  return (
    <section id={id} className="panel scroll-mt-24 rounded-lg border border-line bg-surface/60">
      <header className="border-b border-line px-5 py-4">
        <h2 className="text-base font-semibold text-paper">{title}</h2>
        {intro && <p className="mt-0.5 text-sm text-muted">{intro}</p>}
      </header>
      <div className="divide-y divide-line">{children}</div>
    </section>
  );
}

// one setting: what it is on the left, its control on the right (under it on a phone)
function Row({ label, hint, htmlFor, children, dim = false, indent = false }) {
  return (
    <div className={`flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:gap-8 ${dim ? 'opacity-50' : ''} ${indent ? 'sm:pl-10' : ''}`}>
      <div className="min-w-0">
        {htmlFor ? (
          <label htmlFor={htmlFor} className="block text-sm font-medium text-paper">{label}</label>
        ) : (
          <p className="text-sm font-medium text-paper">{label}</p>
        )}
        {hint && <p className="mt-0.5 text-xs text-muted">{hint}</p>}
      </div>
      <div className="shrink-0">{children}</div>
    </div>
  );
}

// an on/off switch
function Toggle({ id, checked, onChange, disabled, label }) {
  return (
    <button
      id={id}
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-6 w-11 items-center rounded-full border transition-colors disabled:cursor-not-allowed ${checked ? 'border-brass bg-brass' : 'border-line bg-raised'}`}
    >
      <span className={`inline-block h-4 w-4 rounded-full shadow transition-transform ${checked ? 'translate-x-6 bg-night' : 'translate-x-1 bg-muted'}`} />
    </button>
  );
}

// a small number box with its unit after it
function NumberBox({ id, value, min, max, unit, onChange }) {
  return (
    <div className="flex items-center gap-2">
      <input
        id={id} type="number" min={min} max={max} value={value} required
        onChange={(e) => onChange(e.target.value)}
        className="h-9 w-20 rounded-md border border-line bg-night px-3 text-right font-mono text-sm text-paper focus:border-brass focus:outline-none"
      />
      <span className="w-16 text-xs text-muted">{unit}</span>
    </div>
  );
}

// a row of joined buttons, one of which is chosen
function Segmented({ name, value, options, onChange }) {
  return (
    <div role="radiogroup" aria-label={name} className="inline-flex rounded-md border border-line bg-night p-0.5">
      {options.map((o) => {
        const chosen = value === o.value;
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={chosen}
            onClick={() => onChange(o.value)}
            className={`flex items-center gap-2 rounded px-3 py-1.5 text-xs font-medium transition-colors ${chosen ? 'bg-raised text-paper shadow' : 'text-muted hover:text-paper'}`}
          >
            {o.visual}
            {o.label}
          </button>
        );
      })}
    </div>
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

// the two menu positions, as small pictures you can click
function LayoutPicker({ value, onChange }) {
  const options = [
    ['side', 'Side', 'side'],
    ['top', 'Top', 'bar'],
  ];
  return (
    <div role="radiogroup" aria-label="Menu position" className="flex gap-3">
      {options.map(([v, label, kind]) => {
        const chosen = value === v;
        return (
          <button
            key={v}
            type="button"
            role="radio"
            aria-checked={chosen}
            onClick={() => onChange(v)}
            className={`flex flex-col items-center gap-1.5 rounded-md border px-3 pb-2 pt-3 text-xs transition-colors ${chosen ? 'border-brass text-brass' : 'border-line text-muted hover:border-paper hover:text-paper'}`}
          >
            <Sketch kind={kind} />
            <span className={chosen ? 'text-paper' : ''}>{label}</span>
          </button>
        );
      })}
    </div>
  );
}

// the font styles, each shown in its own fonts: a heading word and a line of text
const FONT_STYLES = [
  { value: 'space', name: 'Space', head: 'Geist, system-ui, sans-serif', body: 'Geist, system-ui, sans-serif', weight: 500 },
  { value: 'grunge', name: 'Grunge', head: '"Road Rage", Impact, sans-serif', body: '"JetBrains Mono", monospace', upper: true },
  { value: 'classic', name: 'Classic', head: '"Playfair Display", Georgia, serif', body: 'Jost, system-ui, sans-serif' },
  { value: 'elegant', name: 'Elegant', head: '"Cormorant Garamond", Georgia, serif', body: 'Jost, system-ui, sans-serif' },
  { value: 'modern', name: 'Modern', head: 'Poppins, system-ui, sans-serif', body: 'Poppins, system-ui, sans-serif' },
];
function FontPicker({ value, onChange }) {
  return (
    <div role="radiogroup" aria-label="Font style" className="grid grid-cols-2 gap-3 sm:grid-cols-5">
      {FONT_STYLES.map((f) => {
        const chosen = value === f.value;
        return (
          <button key={f.value} type="button" role="radio" aria-checked={chosen} onClick={() => onChange(f.value)}
            className={`flex w-full flex-col items-start gap-1 rounded-md border px-3 py-2.5 text-left transition ${chosen ? 'border-brass bg-raised' : 'border-line hover:border-paper'}`}>
            <span className="text-[22px] leading-none text-paper" style={{ fontFamily: f.head, fontWeight: f.weight || (f.upper ? 400 : 700), textTransform: f.upper ? 'uppercase' : 'none' }}>Aa</span>
            <span className="text-[11px] text-muted" style={{ fontFamily: f.body }}>{f.name}</span>
          </button>
        );
      })}
    </div>
  );
}

// round colour swatches
function Swatches({ value, onChange }) {
  return (
    <div role="radiogroup" aria-label="Accent colour" className="flex items-center gap-2.5">
      {Object.keys(ACCENTS).map((key) => {
        const chosen = value === key;
        return (
          <button
            key={key}
            type="button"
            role="radio"
            aria-checked={chosen}
            aria-label={ACCENT_NAMES[key]}
            title={ACCENT_NAMES[key]}
            onClick={() => onChange(key)}
            className={`flex h-8 w-8 items-center justify-center rounded-full ring-offset-2 ring-offset-[var(--color-surface)] transition ${chosen ? 'ring-2 ring-paper' : 'hover:scale-110'}`}
            style={{ background: ACCENTS[key][0] }}
          >
            {chosen && <Icon d="M5 12l5 5 9-11" className="h-4 w-4 text-night" />}
          </button>
        );
      })}
    </div>
  );
}

export default function Settings() {
  const { setUser } = useAuth();
  const [form, setForm] = useState(null);
  const [saved, setSaved] = useState(null); // the settings as they are on the server
  const [msg, setMsg] = useState(null); // { type, text }
  const [busy, setBusy] = useState(false);
  const [active, setActive] = useState('notifications');

  useEffect(() => {
    api
      .get('/settings')
      .then(({ data }) => {
        setForm(data.settings);
        setSaved(data.settings);
      })
      .catch((err) => setMsg({ type: 'error', text: getError(err) }));
  }, []);

  // highlight the section that is on screen in the list on the left
  useEffect(() => {
    if (!form || typeof IntersectionObserver === 'undefined') return undefined;
    const observer = new IntersectionObserver(
      (entries) => {
        const seen = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (seen[0]) setActive(seen[0].target.id);
      },
      { rootMargin: '-90px 0px -55% 0px' },
    );
    SECTIONS.forEach(([id]) => {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    });
    return () => observer.disconnect();
  }, [Boolean(form)]);

  // "Settings saved" fades away after 3 seconds
  useEffect(() => {
    if (msg?.type !== 'ok') return undefined;
    const id = setTimeout(() => setMsg(null), 3000);
    return () => clearTimeout(id);
  }, [msg]);

  const changed = useMemo(() => Boolean(form && saved && JSON.stringify(form) !== JSON.stringify(saved)), [form, saved]);

  const set = (key) => (value) => {
    setMsg(null);
    setForm({ ...form, [key]: value });
  };
  const setNotify = (key) => (value) => {
    setMsg(null);
    setForm({ ...form, notify: { ...(form.notify || {}), [key]: value } });
  };

  const save = async (e) => {
    e?.preventDefault();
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
      setSaved(data.settings);
      // the menu reads the settings from the signed-in user, so it changes as soon as this is saved
      setUser((u) => (u ? { ...u, settings: data.settings } : u));
      // the Focus page reads its durations from this browser, so keep them in step
      try {
        localStorage.setItem('focusSettings', JSON.stringify({ focus: data.settings.focusMinutes, brk: data.settings.breakMinutes, sound: data.settings.timerSound }));
      } catch {
        /* storage blocked */
      }
      setMsg({ type: 'ok', text: 'Settings saved' });
    } catch (err) {
      setMsg({ type: 'error', text: getError(err) });
    } finally {
      setBusy(false);
    }
  };

  const jump = (id) => {
    setActive(id);
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  if (!form) return msg ? <p className="alert-error">{msg.text}</p> : <p className="text-muted">Loading settings...</p>;
  const off = !form.notificationsEnabled;

  return (
    <form onSubmit={save} className="mx-auto max-w-5xl pb-24">
      <header className="mb-8 border-b border-line pb-6">
        <h1 className="font-grunge text-48 uppercase leading-none text-paper">Settings</h1>
        <p className="mt-2 text-sm text-muted">Choose how Kaajkormo reminds you, what counts as a good day, and how the app looks.</p>
      </header>

      <div className="grid gap-8 lg:grid-cols-[200px_minmax(0,1fr)]">
        {/* the sections, kept in view while the page scrolls */}
        <nav aria-label="Settings sections" className="hidden lg:block">
          <ul className="sticky top-24 space-y-1">
            {SECTIONS.map(([id, label, icon]) => (
              <li key={id}>
                <button
                  type="button"
                  onClick={() => jump(id)}
                  aria-current={active === id ? 'true' : undefined}
                  className={`flex w-full items-center gap-3 rounded-md px-3 py-2 text-left text-sm transition-colors ${active === id ? 'bg-raised text-paper' : 'text-muted hover:bg-raised/60 hover:text-paper'}`}
                >
                  <span className={active === id ? 'text-brass' : ''}><Icon d={icon} /></span>
                  {label}
                </button>
              </li>
            ))}
            <li className="mt-4 border-t border-line pt-4">
              <Link to="/profile" className="flex items-center gap-3 rounded-md px-3 py-2 text-sm text-muted hover:bg-raised/60 hover:text-paper">
                <Icon d="M20 21a8 8 0 0 0-16 0M12 13a5 5 0 1 0 0-10 5 5 0 0 0 0 10z" />
                Profile and password
              </Link>
            </li>
          </ul>
        </nav>

        <div className="min-w-0 space-y-6">
          {msg?.type === 'error' && <p className="alert-error">{msg.text}</p>}

          <Panel id="notifications" title="Notifications" intro="Alerts in the Notifications list on the Reminders page.">
            <Row label="Show notifications" hint="Turn every alert on or off at once.">
              <Toggle label="Show notifications" checked={form.notificationsEnabled} onChange={set('notificationsEnabled')} />
            </Row>
            {NOTIFY.map(([key, label, hint]) => (
              <Row key={key} label={label} hint={hint} dim={off} indent>
                <Toggle label={label} checked={form.notify?.[key] !== false} disabled={off} onChange={setNotify(key)} />
              </Row>
            ))}
          </Panel>

          <Panel id="goals" title="Daily goals" intro="Your productivity score on the Dashboard and in Analytics is measured against these.">
            <Row label="Tasks per day" hint="1 to 50" htmlFor="dailyTaskGoal">
              <NumberBox id="dailyTaskGoal" min={1} max={50} unit="tasks" value={form.dailyTaskGoal} onChange={set('dailyTaskGoal')} />
            </Row>
            <Row label="Focus time per day" hint="5 to 720" htmlFor="dailyFocusGoal">
              <NumberBox id="dailyFocusGoal" min={5} max={720} unit="minutes" value={form.dailyFocusGoal} onChange={set('dailyFocusGoal')} />
            </Row>
          </Panel>

          <Panel id="timer" title="Focus timer" intro="The first plan on the Focus page, until you make your own there.">
            <Row label="Focus length" hint="1 to 180" htmlFor="focusMinutes">
              <NumberBox id="focusMinutes" min={1} max={180} unit="minutes" value={form.focusMinutes} onChange={set('focusMinutes')} />
            </Row>
            <Row label="Break length" hint="1 to 60" htmlFor="breakMinutes">
              <NumberBox id="breakMinutes" min={1} max={60} unit="minutes" value={form.breakMinutes} onChange={set('breakMinutes')} />
            </Row>
            <Row label="Timer sound" hint="Play the alarm when a focus or break step ends.">
              <Toggle label="Timer sound" checked={form.timerSound} onChange={set('timerSound')} />
            </Row>
          </Panel>

          <Panel id="appearance" title="Appearance" intro="Saved to your account, so it looks the same on every device. On a phone the menu opens from the Menu button.">
            <Row label="Day or night" hint="Night is dark, day is warm ivory with white cards. The sun / moon button at the top right switches it too.">
              <Segmented
                name="Day or night" value={form.mode || 'night'} onChange={set('mode')}
                options={[
                  { value: 'night', label: 'Night', visual: <Icon d="M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5z" className="h-3.5 w-3.5" /> },
                  { value: 'day', label: 'Day', visual: <Icon d="M12 17a5 5 0 1 0 0-10 5 5 0 0 0 0 10zM12 1v2M12 21v2M4.2 4.2l1.4 1.4M18.4 18.4l1.4 1.4M1 12h2M21 12h2M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4" className="h-3.5 w-3.5" /> },
                ]}
              />
            </Row>
            <Row label="Menu by day" hint="By day, the side menu and the top bar can stay black, or turn white for an all-white page.">
              <Segmented
                name="Menu by day" value={form.dayChrome || 'dark'} onChange={set('dayChrome')}
                options={[
                  { value: 'dark', label: 'Black' },
                  { value: 'light', label: 'White' },
                ]}
              />
            </Row>
            <Row label="Animations" hint="Full adds a ring that follows the pointer, buttons that lean toward it and titles that rise out of a blur. Calm keeps things still.">
              <Segmented
                name="Animations" value={form.motion || 'full'} onChange={set('motion')}
                options={[
                  { value: 'full', label: 'Full' },
                  { value: 'calm', label: 'Calm' },
                ]}
              />
            </Row>
            <Row label="Font style" hint="Space is the clean default. Grunge is the original template font. Classic, Elegant and Modern are other calm pairs.">
              <FontPicker value={form.font || 'space'} onChange={set('font')} />
            </Row>
            <Row label="Menu position" hint="A column on the left, or a slim bar across the top.">
              <LayoutPicker value={form.menuPosition || 'side'} onChange={set('menuPosition')} />
            </Row>
            <Row label="Menu labels" hint="With icons only, point at an icon to see its name.">
              <Segmented
                name="Menu labels" value={form.menuLabels || 'both'} onChange={set('menuLabels')}
                options={[
                  { value: 'both', label: 'Icons and names' },
                  { value: 'names', label: 'Names' },
                  { value: 'icons', label: 'Icons' },
                ]}
              />
            </Row>
            <Row label="Accent colour" hint="The current page, main buttons and highlights.">
              <Swatches value={form.accent || 'gold'} onChange={set('accent')} />
            </Row>
            <Row label="Text size" hint="For the whole app.">
              <Segmented
                name="Text size" value={form.textSize || 'normal'} onChange={set('textSize')}
                options={[
                  { value: 'normal', label: 'Normal', visual: <span className="font-mono text-[11px]" aria-hidden="true">Aa</span> },
                  { value: 'large', label: 'Large', visual: <span className="font-mono text-[13px]" aria-hidden="true">Aa</span> },
                  { value: 'xlarge', label: 'Extra large', visual: <span className="font-mono text-[15px] leading-none" aria-hidden="true">Aa</span> },
                ]}
              />
            </Row>
          </Panel>

          <Panel id="general" title="General">
            <Row label="Week starts on" hint="Used by the weekly view in Analytics." htmlFor="weekStartsOn">
              <Segmented
                name="Week starts on" value={form.weekStartsOn} onChange={set('weekStartsOn')}
                options={[
                  { value: 'sunday', label: 'Sunday' },
                  { value: 'monday', label: 'Monday' },
                ]}
              />
            </Row>
          </Panel>

          <Link to="/profile" className="flex items-center justify-between rounded-lg border border-line px-5 py-4 text-sm text-muted hover:border-paper hover:text-paper lg:hidden">
            Profile and password
            <Icon d="M9 18l6-6-6-6" />
          </Link>
        </div>
      </div>

      {/* appears when something is changed, or right after saving */}
      {(changed || msg?.type === 'ok') && (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface/95 backdrop-blur" style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}>
          <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-3 md:px-6">
            <p className={`text-sm ${changed ? 'text-paper' : 'text-sage'}`} role="status">
              {changed ? 'You have unsaved changes' : 'Settings saved'}
            </p>
            {changed && (
              <div className="flex gap-2">
                <button type="button" className="btn-ghost btn-sm" onClick={() => { setForm(saved); setMsg(null); }} disabled={busy}>Discard</button>
                <button className="btn-primary btn-sm" disabled={busy}>{busy ? 'Saving...' : 'Save changes'}</button>
              </div>
            )}
          </div>
        </div>
      )}
    </form>
  );
}
