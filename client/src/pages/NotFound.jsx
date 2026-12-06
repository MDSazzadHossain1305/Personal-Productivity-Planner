import { GLink, Heading, Text } from '../components/Grunge';
import Cursor from '../components/Cursor';
import { BlurWords, WatchingEye } from '../components/Cosmos';
import { usePublicLook } from '../lib/look';

export default function NotFound() {
  usePublicLook();
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-8 overflow-hidden px-6 py-16 text-center">
      <Cursor hideNative />
      {/* the eye follows the pointer and blinks */}
      <WatchingEye className="w-full max-w-2xl drop-shadow-[0_30px_60px_rgba(0,0,0,0.6)]" />
      <p className="font-mono text-12 uppercase tracking-[0.4em] text-brass">Error 404 &middot; lost in time</p>
      <Heading as="h1" size="h2"><BlurWords text="Page not found" /></Heading>
      <Text variant="xl" className="max-w-3xl text-paper">This page does not exist, or it has been moved. We see you, though.</Text>
      <GLink variant="button" to="/">Go back to the planner</GLink>
    </div>
  );
}
