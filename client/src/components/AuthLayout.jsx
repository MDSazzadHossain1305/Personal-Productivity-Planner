import { Link } from 'react-router-dom';
import Logo from './Logo';
import Cursor from './Cursor';
import { TimeHole } from './Cosmos';
import { usePublicLook } from '../lib/look';

export default function AuthLayout({ title, subtitle, children }) {
  usePublicLook();
  return (
    <div className="page-enter">
    <div className="mx-auto flex min-h-screen max-w-6xl flex-col gap-10 px-6 py-8 lg:flex-row lg:items-center lg:gap-16">
      <Cursor />
      {/* the gold black hole from the landing page, in a gallery frame */}
      <section className="hidden lg:block lg:h-[620px] lg:flex-1">
        <div className="h-full border-2 border-paper p-2 shadow-[0_40px_70px_-35px_rgba(0,0,0,0.95)]">
          <div className="relative h-full overflow-hidden border border-brass/50">
            <TimeHole />
            <p className="pointer-events-none absolute bottom-4 left-4 font-mono text-[11px] uppercase tracking-[0.3em] text-muted">Every plan starts somewhere</p>
          </div>
        </div>
      </section>

      <section className="w-full lg:flex-1">
        <Link to="/welcome" aria-label="Kaajkormo home" className="inline-block"><Logo animated /></Link>
        <div className="mt-8 h-px w-full bg-line" aria-hidden="true" />
        <h1 className="title-anim heading mt-8 text-80 md:text-96">{title}</h1>
        <p className="mt-3 text-sm text-muted">{subtitle}</p>
        <div className="mt-8 rounded-3xl border border-paper/10 bg-paper/[0.03] p-6 shadow-[inset_0_1px_0_rgba(255,255,255,0.05)] backdrop-blur-md md:p-8">{children}</div>
      </section>
    </div>
    </div>
  );
}
