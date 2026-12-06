import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import GuestButton from '../components/GuestButton';
import { Container, Dropdown, GLink, Heading, ImageFrame, Text } from '../components/Grunge';
import Logo from '../components/Logo';
import Cursor from '../components/Cursor';
import { BlurWords, ScrollLit, TileGlobe, TimeHole, smooth } from '../components/Cosmos';
import { createMusic } from '../lib/music';
import { usePublicLook } from '../lib/look';

const sections = [
  { title: 'Inside', href: '#inside' },
  { title: 'Features', href: '#features' },
  { title: 'About', href: '#about' },
  { title: 'FAQ', href: '#faq' },
  { title: 'Team', href: '#team' },
];

const cards = [
  { tag: 'Plan', title: 'Tasks and calendar', text: 'Deadlines, priority, events', img: '/img/plan.jpg', alt: 'Notebooks, pencils and a laptop on a wooden desk' },
  { tag: 'Focus', title: 'Pomodoro timer', text: 'Work, break, repeat', img: '/img/focus.jpg', alt: 'Hands holding a phone that shows a timer' },
  { tag: 'Goals', title: 'Goals and milestones', text: 'Big aims in small steps', img: '/img/goals.jpg', alt: 'A laptop and a tablet side by side on a desk' },
  { tag: 'Habits', title: 'Habit tracker', text: 'Streaks and consistency', img: '/img/habits.jpg', alt: 'A phone held in one hand in low light' },
];

const features = [
  ['Tasks', 'Daily and long-term tasks with a deadline, a priority and a status. Search, filter and sort them, and see what is overdue.'],
  ['Calendar', 'Events with a date and a start and end time, in a day, week or month view, each with an optional reminder.'],
  ['Notes', 'Capture a thought in one line. Tag it, pin it, search it, archive it when it is done.'],
  ['Focus timer', 'A Pomodoro timer you can start, pause, resume, stop and reset. Set your own focus and break lengths. Finished sessions are recorded.'],
  ['Goals and milestones', 'Give a goal a target date, split it into milestones and watch the progress bar fill as you tick them off.'],
  ['Habit tracker', 'Daily or weekly habits, a four-week history, the current streak and how consistent you have been.'],
  ['Reminders', 'Set a reminder for a date and time. Kaajkormo also tells you about goal deadlines and habits that are still open today.'],
  ['Dashboard and analytics', 'One page for today: tasks, events, goals, habits and a productivity score. Charts compare your days, weeks and months.'],
  ['Streaks and awards', 'Streaks for tasks, habits and focus sessions, and twenty achievements to unlock along the way.'],
];

const faq = [
  ['Does it cost anything?', 'No. Kaajkormo is a university capstone project and is free to use.'],
  ['Can I try it without an account?', 'Yes. Choose "Or try it as a guest". A guest can use every feature, and everything added as a guest is deleted at logout, or after 12 hours if the tab is simply closed.'],
  ['Who can see my data?', 'Only you. Every task, note, goal and habit is stored against your account, and passwords are saved as a hash, never as plain text.'],
  ['Do I have to install anything?', 'No. It runs in the browser on a laptop or a phone.'],
  ['Will reminders reach me by email?', 'Not yet. Notifications are shown inside the website, on the Reminders page.'],
  ['Can I change the timer length?', 'Yes. Focus can be 1 to 180 minutes and a break 1 to 60 minutes. You set both in Settings.'],
];

const team = [
  { name: 'MD Sazzad Hossain', id: '241-35-305', role: 'Team lead', img: '/img/team/sazzad.jpg', built: ['Sign-in and profile', 'Notes', 'Focus timer', 'Analytics'] },
  { name: 'Raiba Rahman Opshori', id: '241-35-213', role: 'Developer', img: '/img/team/raiba.jpg', built: ['Tasks', 'Goals', 'Reminders', 'Streaks and awards'] },
  { name: 'Ajassum Rubaiya Arin', id: '241-35-286', role: 'Developer', img: '/img/team/arin.jpg', built: ['Calendar', 'Habit tracker', 'Dashboard', 'Settings'] },
];

// "Sound": calm music for the page, with a little moving equaliser while it plays
const landingMusic = { player: null, ctx: null };
function SoundButton({ className = '' }) {
  const [on, setOn] = useState(false);
  useEffect(() => () => landingMusic.player?.stop(0.3), []);
  const toggle = () => {
    try {
      if (!landingMusic.ctx) landingMusic.ctx = new (window.AudioContext || window.webkitAudioContext)();
      if (!landingMusic.player) {
        landingMusic.player = createMusic();
        landingMusic.player.setVolume(45);
      }
      if (on) landingMusic.player.stop(1.2);
      else landingMusic.player.play(landingMusic.ctx, 'deep');
      setOn(!on);
    } catch {
      /* no sound in this browser */
    }
  };
  return (
    <button type="button" onClick={toggle} aria-pressed={on} className={`magnetic inline-flex items-center gap-2 font-mono text-12 uppercase tracking-[0.3em] transition-colors ${on ? 'text-brass' : 'text-muted hover:text-paper'} ${className}`}>
      <span className={`snd-bars ${on ? 'on' : ''}`} aria-hidden="true"><span /><span /><span /><span /></span>
      Sound {on ? 'on' : 'off'}
    </button>
  );
}

function TopNav({ user }) {
  const [open, setOpen] = useState(false);
  const last = user ? { title: 'Open planner', to: '/' } : { title: 'Log in', to: '/login' };
  return (
    <nav className="fixed inset-x-0 top-0 z-40 flex items-center justify-between gap-6 border-b border-paper/10 bg-black/45 px-6 py-4 backdrop-blur-xl backdrop-saturate-150 md:px-10" aria-label="Page">
      <a href="#top" aria-label="Kaajkormo, back to the top" className="shrink-0">
        <span className="xl:hidden"><Logo size="menu" /></span>
        <span className="hidden xl:block"><Logo size="md" /></span>
      </a>
      <ul className="hidden items-center gap-8 lg:flex">
        {sections.map((s) => (
          <li key={s.href} className="whitespace-nowrap"><GLink variant="nav" to={s.href}>{s.title}</GLink></li>
        ))}
        <li><SoundButton /></li>
        <li className="whitespace-nowrap">
          <GLink to={last.to} variant="inline" className="magnetic !no-underline inline-flex items-center rounded-full bg-paper px-4 py-1.5 !font-mono text-sm !font-medium !text-night transition-colors hover:bg-brass">{last.title}</GLink>
        </li>
      </ul>
      <div className="flex items-center gap-4 lg:hidden">
        <SoundButton className="!tracking-[0.15em]" />
        <button className="btn-ghost !px-3 !text-xl" onClick={() => setOpen(true)} aria-label="Open navigation">Menu</button>
      </div>
      {open && (
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-5 bg-night lg:hidden">
          <button className="btn-ghost absolute right-6 top-6 !px-3 !text-xl" onClick={() => setOpen(false)} aria-label="Close navigation">Close</button>
          {sections.map((s) => (
            <GLink key={s.href} variant="nav" to={s.href} onClick={() => setOpen(false)}>{s.title}</GLink>
          ))}
          <GLink variant="nav" to={last.to}>{last.title}</GLink>
        </div>
      )}
    </nav>
  );
}

function Card({ card }) {
  return (
    <div className="mx-auto w-full max-w-[350px]">
      <div className="relative mb-4 aspect-square w-full overflow-hidden">
        <div className="absolute left-2 top-2 z-30 flex items-center gap-2 border-2 border-night bg-paper px-4">
          <span className="font-grunge text-32/8 text-night">{card.tag}</span>
        </div>
        <div className="absolute inset-0 z-20 bg-cover opacity-40" style={{ backgroundImage: 'url(/img/texture.jpg)' }} />
        <img src={card.img} alt={card.alt} loading="lazy" className="photo relative z-10" />
      </div>
      <Heading as="h3" size="h4">{card.title}</Heading>
      <Text variant="md">{card.text}</Text>
    </div>
  );
}

// a thin gold rule with a small diamond in the middle
function Ornament({ className = '' }) {
  return (
    <div className={`flex items-center gap-3 ${className}`} aria-hidden="true">
      <span className="h-px flex-1 bg-brass/50" />
      <span className="size-1.5 rotate-45 bg-brass" />
      <span className="h-px flex-1 bg-brass/50" />
    </div>
  );
}

// fades its content up into place the first time it scrolls into view (skipped for reduced motion)
function Reveal({ delay = 0, className = '', children }) {
  const ref = useRef(null);
  const [shown, setShown] = useState(() => typeof window === 'undefined' || !('IntersectionObserver' in window));
  useEffect(() => {
    if (shown || !ref.current) return undefined;
    const io = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) { setShown(true); io.disconnect(); }
    }, { threshold: 0.15 });
    io.observe(ref.current);
    return () => io.disconnect();
  }, [shown]);
  return (
    <div
      ref={ref}
      style={{ transitionDelay: `${delay}ms` }}
      className={`transition-all duration-1000 ease-out motion-reduce:translate-y-0 motion-reduce:opacity-100 motion-reduce:transition-none ${shown ? 'translate-y-0 opacity-100' : 'translate-y-8 opacity-0'} ${className}`}
    >
      {children}
    </div>
  );
}

// one portrait in a gallery frame: white border, a gold hairline inside it, the role on a gold plaque
function Member({ member }) {
  return (
    <figure className="group mx-auto flex w-full max-w-[380px] flex-col gap-3 transition-transform duration-700 ease-out hover:-translate-y-1.5">
      <div className="border-2 border-paper p-2 shadow-[0_40px_70px_-35px_rgba(0,0,0,0.95)]">
        <div className="border border-brass/50 p-2 transition-colors duration-700 group-hover:border-brass">
          <div className="relative aspect-[4/5] w-full overflow-hidden">
            <img
              src={member.img}
              alt={`Portrait of ${member.name}`}
              width="720"
              height="900"
              loading="lazy"
              className="photo transition duration-1000 ease-out group-hover:scale-[1.04] group-hover:brightness-110"
            />
            <div className="pointer-events-none absolute inset-0 bg-cover opacity-20" style={{ backgroundImage: 'url(/img/texture.jpg)' }} />
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-2/5 bg-linear-to-t from-night/90 to-transparent" />
            <span className="absolute bottom-3 left-3 inline-flex items-center gap-2 border border-brass/70 bg-night/70 px-3 py-1.5 font-mono text-12 font-semibold uppercase tracking-[0.3em] text-brass backdrop-blur-sm">
              <span className="size-1.5 rotate-45 bg-brass" aria-hidden="true" />
              {member.role}
            </span>
          </div>
        </div>
      </div>
      <figcaption className="flex flex-col gap-3 pt-4">
        <Heading as="h3" size="h4" className="text-balance lg:flex lg:min-h-[2em] lg:items-end">{member.name}</Heading>
        <p className="font-mono text-12 uppercase tracking-[0.3em] text-muted">Student ID {member.id}</p>
        <Ornament className="my-1" />
        <ul className="grid grid-cols-2 gap-x-4 gap-y-2 font-mono text-[0.9rem] leading-snug text-paper" aria-label={`Features built by ${member.name}`}>
          {member.built.map((b) => (
            <li key={b} className="flex items-baseline gap-2">
              <span className="size-1 shrink-0 -translate-y-0.5 rotate-45 bg-brass/80" aria-hidden="true" />
              {b}
            </li>
          ))}
        </ul>
      </figcaption>
    </figure>
  );
}

// The opening: a gold black hole with a clock dial. Scrolling pulls you in: the title blurs away,
// "Follow the clock." appears, time runs faster (see the read-out), and past the horizon it all goes
// dark before the rest of the page.
function Hero({ user, start }) {
  const wrap = useRef(null);
  const progress = useRef(0);
  const intro = useRef(null);
  const line1 = useRef(null);
  const line2 = useRef(null);
  const hint = useRef(null);
  const hudDist = useRef(null);
  const hudTime = useRef(null);
  const hudClock = useRef(null);

  useEffect(() => {
    let raf = 0;
    // fades something in between a and b and out between c and d, with a blur either side
    const show = (el, v, a, b, c, d) => {
      if (!el) return;
      const o = smooth(a, b, v) * (1 - smooth(c, d, v));
      el.style.opacity = o.toFixed(3);
      el.style.filter = o > 0.995 ? 'none' : `blur(${((1 - o) * 16).toFixed(1)}px)`;
      el.style.transform = `translateY(${((1 - o) * (v < b ? 24 : -24)).toFixed(1)}px)`;
      el.style.visibility = o < 0.01 ? 'hidden' : 'visible';
    };
    const update = () => {
      raf = 0;
      const el = wrap.current;
      if (!el) return;
      const total = el.offsetHeight - window.innerHeight;
      const p = Math.min(1, Math.max(0, -el.getBoundingClientRect().top / total));
      progress.current = p;
      show(intro.current, p, -1, 0, 0.04, 0.2);
      show(line1.current, p, 0.22, 0.32, 0.46, 0.56);
      show(line2.current, p, 0.66, 0.76, 0.9, 0.99);
      show(hint.current, p, -1, 0, 0.02, 0.08);
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    const clock = setInterval(() => {
      if (hudClock.current) hudClock.current.textContent = new Date().toLocaleTimeString('en-GB');
    }, 1000);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      cancelAnimationFrame(raf);
      clearInterval(clock);
    };
  }, []);

  const hud = (dist, dilation) => {
    if (hudDist.current) hudDist.current.textContent = dist.toFixed(1);
    if (hudTime.current) hudTime.current.textContent = dilation.toFixed(2);
  };

  return (
    <section ref={wrap} className="relative h-[330vh]" aria-label="Kaajkormo">
      <div className="sticky top-0 h-[100svh] overflow-hidden">
        <TimeHole progress={progress} onHud={hud} className="absolute inset-0" />

        {/* read-out in the corner, as on an instrument */}
        <dl className="absolute right-6 top-24 z-10 grid grid-cols-[auto_auto] gap-x-3 gap-y-1 text-right font-mono text-[11px] uppercase tracking-[0.2em] text-muted md:right-10 md:top-28">
          <dt>distance</dt><dd className="tabular-nums text-paper"><span ref={hudDist}>24.0</span> Rs</dd>
          <dt>time</dt><dd className="tabular-nums text-brass"><span ref={hudTime}>1.02</span>&times;</dd>
          <dt>local</dt><dd className="tabular-nums text-paper" ref={hudClock}>{new Date().toLocaleTimeString('en-GB')}</dd>
        </dl>

        {/* the title, bottom left */}
        <div ref={intro} className="absolute inset-x-6 bottom-10 z-10 flex flex-col items-start gap-5 md:inset-x-10 md:bottom-14">
          <p className="font-mono text-12 uppercase tracking-[0.35em] text-brass">Personal productivity planner &middot; SE331 Group 04</p>
          <Heading as="h1" size="h1" className="drop-shadow-[0_6px_30px_rgba(0,0,0,0.8)]"><BlurWords text="Kaaj kormo" delay={200} step={160} /></Heading>
          <Text className="max-w-md text-paper/85">Tasks, calendar, notes, focus, goals and habits. From the first plan to the last tick, in one place.</Text>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
            <GLink variant="button" to={start}>{user ? 'Open your planner' : 'Start planning'}</GLink>
            {!user && (
              <GuestButton className="magnetic cursor-pointer font-grunge text-24 uppercase tracking-wide text-paper underline decoration-2 underline-offset-4 hover:text-muted">
                Or try it as a guest
              </GuestButton>
            )}
          </div>
        </div>

        <div ref={hint} className="pointer-events-none absolute bottom-6 left-1/2 z-10 hidden -translate-x-1/2 flex-col items-center gap-2 md:flex">
          <span className="fall-line" />
          <span className="font-mono text-[10px] uppercase tracking-[0.35em] text-muted">Scroll to fall in</span>
        </div>

        {/* the lines met on the way down */}
        <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center px-6 text-center">
          <p ref={line1} className="invisible font-grunge text-64 uppercase leading-none text-paper drop-shadow-[0_4px_24px_rgba(0,0,0,0.9)] md:text-128" style={{ opacity: 0 }}>
            Follow the clock.
          </p>
        </div>
        <div className="pointer-events-none absolute inset-0 z-10 flex flex-col items-center justify-center gap-6 px-6 text-center">
          <p ref={line2} className="invisible max-w-5xl font-grunge text-48 uppercase leading-none text-paper md:text-96" style={{ opacity: 0 }}>
            Beyond the horizon, <span className="text-brass">plans become done.</span>
          </p>
        </div>
      </div>
    </section>
  );
}

export default function Landing() {
  const { user } = useAuth();
  const start = user ? '/' : '/register';
  usePublicLook(user?.settings?.font);

  return (
    <div id="top">
      <Cursor hideNative />
      <TopNav user={user} />
      <Hero user={user} start={start} />

      <div className="px-6 pt-24 md:px-8 md:pt-32">
      <main className="flex flex-col gap-28 lg:gap-40 xl:gap-48">

        {/* what is inside */}
        <Container variant="lg" id="inside" className="scroll-mt-24 items-center">
          <Heading className="text-center"><BlurWords text="Inside" /></Heading>
          <div className="grid w-full grid-cols-1 gap-16 lg:grid-cols-2">
            {cards.map((c) => <Card key={c.tag} card={c} />)}
          </div>
          <GLink variant="button" to={start}>{user ? 'Open your planner' : 'Create an account'}</GLink>
        </Container>

        {/* feature list */}
        <Container variant="xl" id="features" className="scroll-mt-24">
          <Heading className="text-center"><BlurWords text="Features" /></Heading>
          <div className="grid items-center gap-10 lg:grid-cols-[1.15fr_1fr] lg:gap-16">
            <div className="flex flex-col gap-4 border-3 border-paper p-6">
              {features.map(([title, text]) => (
                <Dropdown key={title} title={title}>{text}</Dropdown>
              ))}
            </div>
            {/* a globe of tiles: every tile a day, turning toward the pointer */}
            <div className="relative mx-auto aspect-square w-full max-w-[520px]">
              <TileGlobe />
              <p className="absolute bottom-2 right-2 font-mono text-[11px] uppercase tracking-[0.25em] text-muted">420 tiles &middot; one for every day</p>
            </div>
          </div>
        </Container>

        {/* about */}
        <Container variant="xl" id="about" className="scroll-mt-24">
          <Heading className="text-center"><BlurWords text="About" /></Heading>
          <div className="flex flex-col gap-10 lg:flex-row lg:gap-16">
            <div className="flex flex-col items-start gap-6 text-paper lg:flex-1 lg:pt-6">
              <ScrollLit className="text-40/10 font-grunge" text="Kaajkormo is Bangla for the everyday work that fills a day. This planner keeps all of it in one place." />
              <Text>Most people plan with four or five separate tools: a to-do app, a calendar, a notes app, a timer. Kaajkormo puts them behind one login, so today&apos;s tasks, the next event and the habit you promised yourself are on the same screen.</Text>
              <Text>It is the SE331 capstone project of Group 04: MD Sazzad Hossain, Raiba Rahman Opshori and Ajassum Rubaiya Arin. It is built with React, Express and MongoDB.</Text>
              <GLink variant="button" to={start}>{user ? 'Open your planner' : 'Start planning'}</GLink>
            </div>
            <div className="h-[380px] w-full lg:h-[500px] lg:flex-1">
              <ImageFrame src="/img/desk.jpg" alt="Hands typing on a laptop beside a notebook and a phone" />
            </div>
          </div>
        </Container>

        {/* faq */}
        <Container variant="md" id="faq" className="scroll-mt-24">
          <Heading className="text-center"><BlurWords text="FAQ" /></Heading>
          <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-4 border-3 border-paper p-6">
              {faq.map(([title, text]) => (
                <Dropdown key={title} title={title}>{text}</Dropdown>
              ))}
            </div>
          </div>
        </Container>

        {/* team */}
        <Container variant="xl" id="team" className="scroll-mt-24">
          <div className="flex flex-col items-center gap-8">
            <Heading className="text-center"><BlurWords text="Team" /></Heading>
            <div className="flex w-full max-w-xl items-center justify-center gap-3 text-brass sm:gap-4">
              <span className="hidden h-px flex-1 bg-brass/50 sm:block" />
              <span className="size-1.5 rotate-45 bg-brass" aria-hidden="true" />
              <span className="whitespace-nowrap font-mono text-[0.7rem] uppercase tracking-[0.25em] sm:text-12 sm:tracking-[0.4em]">The people behind Kaajkormo</span>
              <span className="size-1.5 rotate-45 bg-brass" aria-hidden="true" />
              <span className="hidden h-px flex-1 bg-brass/50 sm:block" />
            </div>
          </div>
          <div className="flex flex-col gap-16 lg:gap-24">
            <ScrollLit className="mx-auto max-w-3xl text-center text-40/10 font-grunge" text="Three students, twelve features, one planner. Each of us built four of them." />
            <div className="grid grid-cols-1 gap-16 lg:grid-cols-3 lg:gap-10">
              {team.map((m, i) => (
                <Reveal key={m.id} delay={i * 150}>
                  <Member member={m} />
                </Reveal>
              ))}
            </div>
            <Reveal delay={450} className="mx-auto w-full max-w-2xl">
              <div className="border-2 border-paper p-2">
                <div className="flex flex-col items-center gap-3 border border-brass/50 px-6 py-10 text-center md:px-12">
                  <span className="font-mono text-12 uppercase tracking-[0.4em] text-brass">Supervised by</span>
                  <Heading as="p" size="h4">Sadia Sultana Dia</Heading>
                  <Ornament className="w-40" />
                  <Text className="text-muted">Department of Software Engineering, Daffodil International University</Text>
                  <p className="font-mono text-12 uppercase tracking-[0.3em] text-paper">SE331 Capstone &middot; Group 04 &middot; Section D1</p>
                </div>
              </div>
            </Reveal>
          </div>
        </Container>
      </main>

      <footer className="m-auto mt-32 flex w-full flex-col gap-20 pb-8 xl:max-w-8/10">
        <div className="flex flex-col gap-10 md:flex-row">
          <div className="flex-1 text-center md:text-left">
            <Heading as="h3" size="h4" className="mb-5"><a href="#team" className="hover:text-muted">Team</a></Heading>
            <ul className="font-mono text-16/8 text-paper">
              <li>MD Sazzad Hossain</li>
              <li>Raiba Rahman Opshori</li>
              <li>Ajassum Rubaiya Arin</li>
            </ul>
          </div>
          <div className="flex-1 text-center md:text-right">
            <Heading as="h3" size="h4" className="mb-5">Navigation</Heading>
            <ul>
              <li><GLink variant="nav" to="/login">Log in</GLink></li>
              <li><GLink variant="nav" to="/register">Register</GLink></li>
              <li><GLink variant="nav" to="#features">Features</GLink></li>
            </ul>
          </div>
        </div>
        <div className="text-center font-mono text-16/8 text-paper">
          <p>Kaajkormo &copy; {new Date().getFullYear()} SE331 Group 04</p>
          <p>
            Design based on the <GLink to="https://github.com/jessgaspardev/grunge" target="_blank" rel="noopener noreferrer">Grunge</GLink> template
            by Jess Gaspar. <Link to="/login" className="link">Log in</Link>
          </p>
        </div>
      </footer>
      </div>
    </div>
  );
}
