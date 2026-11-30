import { Link } from "react-router-dom";
import { T, useList } from "../editable";
import { usePageMeta } from "../seo";
import { useCollection } from "../data";
import { Picture } from "../picture";
import { formatDate } from "../lib/format";
import { useReviewStats, useTerms, type Product, type Review, type TeamMember } from "../lib/shop";
import Grid from "../components/Grid";
import Icon, { type IconName } from "../components/Icon";
import PhotoBand from "../components/PhotoBand";
import { cream } from "../components/ProductCard";
import Rating from "../components/Rating";
import SectionHead from "../components/SectionHead";

/**
 * WHO IS BEHIND IT: the story, the team, what customers say. Opens on the
 * roastery photograph with its line laid on it; then the story beside a
 * second photograph, the roastery in four figures that count up, the five
 * steps from green bean to door, the four people (names and roles, no
 * faces — the owner has not given photographs, and a stranger's face would
 * be a false claim), and the reviews.
 */
export default function About() {
  usePageMeta("pages.about.title", "pages.about.description");
  const terms = useTerms();
  const story = useList<string>("pages.about.story");
  const steps = useList<{ title: string; text: string; icon: IconName }>("pages.about.process");
  const team = useCollection<TeamMember>("team", { pageSize: 12 }).items;
  const reviews = useCollection<Review>("reviews", { sort: "-date", pageSize: 6 }).items;
  // The figures that are counts are counted: the beans on sale are the ones
  // /shop lists, the rating is the reviews' own average.
  const beans = useCollection<Product>("products", { where: { status: "live" }, pageSize: 1 }).total;
  const stats = useReviewStats();
  const figure = "font-display text-5xl font-semibold tabular-nums tracking-tight text-ink lg:text-6xl";
  return (
    <div className="pt-8">
      <PhotoBand image="/images/about-roastery.jpg" aside={terms && (
        <p data-record="shop:hat-moc" className="rounded-[var(--radius-sm)] bg-[var(--pill-dark)] px-5 py-3 text-sm"><T k="pages.about.fig_founded" /> <span className="font-display text-3xl font-semibold tabular-nums">{terms.founded}</span></p>
      )}>
        <T k="pages.about.band_title" as="h1" className="max-w-[16ch] font-display text-[length:var(--size-h1)] font-semibold leading-[1.08]" />
        <Link to="/shop" className={cream}><T k="pages.about.band_cta" /></Link>
      </PhotoBand>

      <section className="pt-24">
        <SectionHead k="pages.about.story_head" />
        <div className="flex flex-col gap-10 lg:flex-row lg:items-center lg:gap-16">
          <div className="relative aspect-[4/5] overflow-hidden rounded lg:w-5/12">
            <Picture src="/images/about-hands.jpg" alt="" width={800} height={1000} className="absolute inset-0 h-full w-full object-cover" />
          </div>
          <div className="flex flex-col gap-5 lg:w-7/12">
            {story.map((p, i) => (
              <T key={p.slice(0, 12)} k={`pages.about.story.${i}`} as="p" className={`max-w-[62ch] leading-relaxed ${i === 0 ? "font-display text-2xl text-ink" : "text-ink-soft"}`} />
            ))}
          </div>
        </div>
      </section>

      {terms && (
        <section className="pt-24" data-record="shop:hat-moc">
          <SectionHead k="pages.about.figures_head" />
          <div className="grid grid-cols-2 border-y border-line lg:grid-cols-4">
            <div className="border-b border-r border-line p-6 lg:border-b-0 lg:p-8"><p className={figure}><span data-count="">{terms.founded}</span></p><p className="mt-2 text-sm text-ink-soft"><T k="pages.about.fig_founded" /></p></div>
            <div className="border-b border-line p-6 lg:border-b-0 lg:border-r lg:p-8"><p className={figure}><span data-count="" data-testid="about-beans">{beans}</span></p><p className="mt-2 text-sm text-ink-soft"><T k="pages.about.fig_beans" /></p></div>
            <div className="border-r border-line p-6 lg:p-8"><p className={figure}><span data-count="">{terms.kg_per_week}</span></p><p className="mt-2 text-sm text-ink-soft"><T k="pages.about.fig_kg" /></p></div>
            <div className="p-6 lg:p-8"><p className={figure}><span>{stats.average.toFixed(1)}</span></p><p className="mt-2 text-sm text-ink-soft"><T k="pages.about.fig_rating" /></p></div>
          </div>
        </section>
      )}

      <section className="pt-24">
        <SectionHead k="pages.about.process_head" />
        <ol className="grid gap-px overflow-hidden rounded bg-line md:grid-cols-5">
          {steps.map((s, i) => (
            <li key={s.title} className="flex flex-col gap-3 bg-surface p-6">
              <span className="flex items-center justify-between text-accent"><Icon name={s.icon} size={26} /><span className="font-display text-2xl font-semibold tabular-nums text-ink-soft">{i + 1}</span></span>
              <T k={`pages.about.process.${i}.title`} as="h3" className="font-display text-xl font-semibold text-ink" />
              <T k={`pages.about.process.${i}.text`} as="p" className="text-sm leading-relaxed text-ink-soft" />
            </li>
          ))}
        </ol>
      </section>

      {team.length > 0 && (
        <section className="pt-24">
          <SectionHead k="pages.about.team_head" />
          <Grid count={team.length} max={4} phone={1}>
            {team.map((m) => (
              <article key={m.id} data-record={`team:${m.id}`} className="flex h-full flex-col gap-3 border-t-2 border-accent pt-5">
                <h3 className="font-display text-3xl font-semibold text-ink">{m.name}</h3>
                <p className="text-sm font-medium uppercase tracking-wider text-accent">{m.role}</p>
                <p className="text-sm leading-relaxed text-ink-soft">{m.line}</p>
                {m.since && <p className="mt-auto text-xs text-ink-soft"><T k="pages.about.since" /> <span className="tabular-nums">{m.since}</span></p>}
              </article>
            ))}
          </Grid>
        </section>
      )}

      {reviews.length > 0 && (
        <section className="pt-24">
          <SectionHead k="pages.about.reviews_head" />
          <Grid count={reviews.length} max={3} phone={1}>
            {reviews.map((r) => (
              <figure key={r.id} data-record={`reviews:${r.id}`} className="flex h-full flex-col gap-4 rounded bg-surface p-6">
                <Rating value={r.rating} />
                <blockquote className="leading-relaxed text-ink">“{r.text}”</blockquote>
                <figcaption className="mt-auto flex justify-between border-t border-line pt-4 text-sm">
                  <span><span className="font-medium text-ink">{r.name}</span>{r.district && <span className="text-ink-soft"> · {r.district}</span>}</span>
                  <span className="tabular-nums text-ink-soft">{formatDate(r.date)}</span>
                </figcaption>
              </figure>
            ))}
          </Grid>
          <p className="mt-12 text-center"><Link to="/shop" className={`border border-[var(--accent)] ${cream}`}><T k="pages.about.cta" /></Link></p>
        </section>
      )}
    </div>
  );
}
