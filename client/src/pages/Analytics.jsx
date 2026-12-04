import { useEffect, useState } from 'react';
import api, { getError } from '../api/axios';

const PERIODS = [
  { id: 'daily', label: 'Daily', one: 'day', now: 'Today', before: 'Yesterday' },
  { id: 'weekly', label: 'Weekly', one: 'week', now: 'This week', before: 'Last week' },
  { id: 'monthly', label: 'Monthly', one: 'month', now: 'This month', before: 'Last month' },
];

const METRICS = [
  { id: 'score', label: 'Productivity score', unit: '' },
  { id: 'tasksCompleted', label: 'Tasks completed', unit: '' },
  { id: 'focusMinutes', label: 'Focus minutes', unit: ' min' },
  { id: 'habitCheckins', label: 'Habit check-ins', unit: '' },
];

function Change({ value }) {
  if (value === null) return <span className="text-xs text-muted">new</span>;
  if (value === 0) return <span className="text-xs text-muted">no change</span>;
  return <span className={`text-xs ${value > 0 ? 'text-sage' : 'text-rose'}`}>{value > 0 ? '+' : ''}{value}%</span>;
}

// a bar chart made of plain boxes: one column per day, week or month
function BarChart({ buckets, metric, focus }) {
  const max = Math.max(1, ...buckets.map((b) => b[metric.id]));
  // 31 days need more room than 5 weeks: on a small screen the chart scrolls sideways instead
  const minWidth = `${Math.max(32, buckets.length * 2.4)}rem`;
  const small = buckets.length > 14;
  return (
    <div className="overflow-x-auto">
      <div style={{ minWidth }} className="flex h-64 items-end gap-1 border-b-2 border-paper sm:gap-2" role="img" aria-label={`${metric.label} bar chart`}>
        {buckets.map((b, i) => {
          const value = b[metric.id];
          const now = i === focus;
          return (
            <div key={b.from} className="flex h-full flex-1 flex-col items-center justify-end gap-1" title={b.future ? `${b.label}: still to come` : `${b.label}: ${value}${metric.unit}`}>
              {!b.future && <span className={`tabular-nums text-muted ${small ? 'text-[10px]' : 'text-xs'}`}>{value}</span>}
              <div className={`w-full ${now ? 'bg-brass' : 'bg-paper'}`} style={{ height: `${(value / max) * 85}%`, minHeight: value ? 2 : 0 }} />
            </div>
          );
        })}
      </div>
      <div style={{ minWidth }} className="flex gap-1 pt-1 sm:gap-2">
        {buckets.map((b, i) => (
          <span key={b.from} className={`flex-1 text-center text-[10px] leading-tight ${i === focus ? 'font-semibold text-brass' : b.future ? 'text-faint opacity-50' : 'text-faint'}`}>
            {small ? b.label.split(' ')[0] : b.label}
          </span>
        ))}
      </div>
    </div>
  );
}

const HINT = {
  daily: 'Every day of the month, from the 1st.',
  weekly: 'Every week of the month, as rows of the calendar.',
  monthly: 'Every month of the year, January to December.',
};

// loads one calendar page of the report; each section of the page has its own
function useReport(period, page) {
  const [report, setReport] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => {
    let live = true;
    setReport(null);
    api
      .get('/analytics', { params: { period, page: page || undefined } })
      .then(({ data }) => {
        if (!live) return;
        setReport(data);
        setError('');
      })
      .catch((err) => live && setError(getError(err)));
    return () => {
      live = false;
    };
  }, [period, page]);
  return { report, error };
}

// Daily / Weekly / Monthly for one section, as a drop-down box
function PeriodPicker({ value, onChange, name }) {
  return (
    <select className="input w-auto" value={value} onChange={(e) => onChange(e.target.value)} aria-label={`${name}: show by`}>
      {PERIODS.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}
    </select>
  );
}

// like a page of the Calendar: < December 2026 >
function PageNav({ report, period, page, setPage }) {
  const unit = period === 'monthly' ? 'year' : 'month';
  return (
    <div className="flex flex-wrap items-center gap-3">
      <button type="button" className="btn-ghost !px-3 !py-1" disabled={!report} onClick={() => setPage(report.prevPage)} aria-label={`Previous ${unit}`}>&lt;</button>
      <p className="min-w-[10rem] text-center font-mono text-paper" aria-live="polite">{report ? report.title : '...'}</p>
      <button type="button" className="btn-ghost !px-3 !py-1" disabled={!report?.nextPage} onClick={() => setPage(report.nextPage)} aria-label={`Next ${unit}`}>&gt;</button>
      {page && <button type="button" className="text-sm text-brass underline" onClick={() => setPage('')}>Back to today</button>}
      <p className="w-full text-xs text-faint sm:ml-auto sm:w-auto">{HINT[period]}</p>
    </div>
  );
}

// 1. this day, week or month against the one before
function Overview() {
  const [period, setPeriod] = useState('weekly');
  const { report, error } = useReport(period, '');
  const info = PERIODS.find((p) => p.id === period);
  return (
    <section>
      <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
        <h2 className="heading text-40">{info.now} / {info.before}</h2>
        <PeriodPicker value={period} onChange={setPeriod} name="Overview" />
      </div>
      {error && <p className="alert-error">{error}</p>}
      {!report && !error && <p className="text-muted">Loading the numbers...</p>}
      {report && (
        <div className="grid grid-cols-2 border-y-2 border-paper lg:grid-cols-4">
          {METRICS.map((m, i) => (
            <div key={m.id} className={`px-4 py-5 ${i % 2 ? 'border-l border-line' : ''} ${i > 0 ? 'lg:border-l lg:border-line' : ''} ${i < 2 ? 'border-b border-line lg:border-b-0' : ''}`}>
              <p className="heading text-64">{report.current[m.id]}</p>
              <p className="mt-1 text-sm text-muted">{m.label}</p>
              <p className="mt-1 text-xs text-faint">
                before: {report.previous[m.id]}{m.unit} <Change value={report.changes[m.id]} />
              </p>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

// 2. the bar chart of one calendar page
function Chart() {
  const [period, setPeriod] = useState('daily');
  const [page, setPage] = useState('');
  const [metricId, setMetricId] = useState('score');
  const { report, error } = useReport(period, page);
  const info = PERIODS.find((p) => p.id === period);
  const metric = METRICS.find((m) => m.id === metricId);
  const choose = (id) => {
    setPeriod(id);
    setPage('');
  };
  return (
    <section className="card space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="heading text-40">{metric.label}</h2>
        <div className="flex flex-wrap gap-3">
          <PeriodPicker value={period} onChange={choose} name="Chart" />
          <select className="input w-auto" value={metricId} onChange={(e) => setMetricId(e.target.value)} aria-label="What the chart shows">
            {METRICS.map((m) => <option key={m.id} value={m.id}>{m.label}</option>)}
          </select>
        </div>
      </div>
      <PageNav report={report} period={period} page={page} setPage={setPage} />
      {error && <p className="alert-error">{error}</p>}
      {!report && !error && <p className="text-muted">Loading the chart...</p>}
      {report && (
        <>
          <BarChart buckets={report.buckets} metric={metric} focus={report.focus} />
          <p className="text-sm text-muted">
            {metricId === 'score' ? 'Average' : 'Total'} for {report.title}{report.isCurrent ? ' so far' : ''}: <span className="text-paper">{report.totals[metricId]}{metric.unit}</span>.
            Best {info.one}: <span className="text-paper">{report.best.label}</span> with a score of {report.best.score}.
          </p>
        </>
      )}
    </section>
  );
}

// 3. compare any two days, weeks or months of one calendar page
function Compare() {
  const [period, setPeriod] = useState('weekly');
  const [page, setPage] = useState('');
  const [pick, setPick] = useState({ a: 0, b: 0 });
  const { report, error } = useReport(period, page);
  const info = PERIODS.find((p) => p.id === period);
  // the bars up to today, and the one before the page when "now" is its first bar
  const options = report ? [...(report.focus === 0 ? [report.previous] : []), ...report.buckets.filter((b) => !b.future)] : [];
  useEffect(() => {
    if (!report) return;
    const shift = report.focus === 0 ? 1 : 0;
    setPick({ a: report.focus + shift - 1, b: report.focus + shift }); // "now" and the one before it
  }, [report]);
  const choose = (id) => {
    setPeriod(id);
    setPage('');
  };
  const ready = report && options[pick.a] && options[pick.b];
  return (
    <section className="card space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="heading text-40">Compare two {info.one}s</h2>
        <PeriodPicker value={period} onChange={choose} name="Compare" />
      </div>
      <PageNav report={report} period={period} page={page} setPage={setPage} />
      {error && <p className="alert-error">{error}</p>}
      {!report && !error && <p className="text-muted">Loading...</p>}
      {ready && (
        <>
          <div className="grid gap-3 sm:grid-cols-2">
            {['a', 'b'].map((side) => (
              <div key={side}>
                <label className="label" htmlFor={`pick-${side}`}>{side === 'a' ? 'First' : 'Second'} {info.one}</label>
                <select id={`pick-${side}`} className="input" value={pick[side]} onChange={(e) => setPick({ ...pick, [side]: Number(e.target.value) })}>
                  {options.map((b, i) => <option key={b.from} value={i}>{b.label}</option>)}
                </select>
              </div>
            ))}
          </div>
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b-2 border-paper text-left text-xs uppercase text-muted">
                <th className="py-2 font-semibold">Measure</th>
                <th className="py-2 text-right font-semibold">{options[pick.a].label}</th>
                <th className="py-2 text-right font-semibold">{options[pick.b].label}</th>
                <th className="py-2 text-right font-semibold">Difference</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {METRICS.map((m) => {
                const a = options[pick.a][m.id];
                const b = options[pick.b][m.id];
                const diff = b - a;
                return (
                  <tr key={m.id}>
                    <td className="py-2 text-paper">{m.label}</td>
                    <td className="py-2 text-right tabular-nums">{a}{m.unit}</td>
                    <td className="py-2 text-right tabular-nums">{b}{m.unit}</td>
                    <td className={`py-2 text-right tabular-nums ${diff > 0 ? 'text-sage' : diff < 0 ? 'text-rose' : 'text-muted'}`}>{diff > 0 ? '+' : ''}{diff}{m.unit}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </>
      )}
    </section>
  );
}

// The Analytics page: three parts, each with its own Daily / Weekly / Monthly choice
export default function Analytics() {
  return (
    <div className="space-y-8">
      <h1 className="page-title">Analytics</h1>
      <Overview />
      <Chart />
      <Compare />
    </div>
  );
}
