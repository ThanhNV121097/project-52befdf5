import { T, useContent } from "../editable";
import { SignInForm } from "../components/admin/SignInPage";
import LogoMark from "../components/LogoMark";
import { Picture } from "../picture";

/**
 * The way into the roastery's own side: the sign-in form on the management
 * area's neutral ground at the left, and the roaster at work at the right —
 * the split screen sign-in pages are drawn as, so the person signing in at
 * seven knows whose shop this is.
 */
export default function AdminSignIn() {
  const note = useContent("pages.admin.signin.note");
  return (
    <div className="flex min-h-screen flex-col lg:grid lg:grid-cols-2">
      <div data-dashboard="true" className="flex flex-1 flex-col justify-center gap-8 px-6 py-12 lg:px-16">
        <p className="flex items-center gap-2 font-display text-2xl font-semibold text-ink"><LogoMark className="h-7 w-7" /><T k="site.name" /></p>
        <div className="max-w-sm">
          <T k="pages.admin.signin.title" as="h1" className="text-3xl font-semibold text-ink" />
          <T k="pages.admin.signin.description" as="p" className="mt-2 text-sm leading-relaxed text-ink-soft" />
        </div>
        <div className="w-full max-w-sm"><SignInForm to="/admin" note={note} /></div>
      </div>
      <div className="relative order-first h-56 shrink-0 sm:h-80 lg:order-none lg:h-auto">
        <Picture src="/images/hero-roaster.jpg" alt="" loading="eager" width={1200} height={1600} className="absolute inset-0 h-full w-full object-cover" />
      </div>
    </div>
  );
}
