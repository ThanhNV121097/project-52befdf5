import { useState } from "react";
import { Link } from "react-router-dom";
import { T, useContent, useList } from "../editable";
import { usePageMeta } from "../seo";
import { useCollection } from "../data";
import { Picture } from "../picture";
import { SplitHeading } from "../motion";
import { formatDate } from "../lib/format";
import { useReviewStats, useTerms, type Department, type Product, type Promise as Promised, type Review, type Slide } from "../lib/shop";
import { digits } from "../components/ContactDock";
import Grid from "../components/Grid";
import Icon from "../components/Icon";
import PhotoCard from "../components/PhotoCard";
import ProductCard, { brown, cream } from "../components/ProductCard";
import Rating from "../components/Rating";
import SectionHead from "../components/SectionHead";
import SiteHeader from "../components/SiteHeader";

const onPhotoDark = "whitespace-nowrap rounded-[var(--radius-sm)] bg-[var(--pill-dark)] px-5 py-2.5 text-sm font-medium text-[var(--on-photo)]";
const onPhotoLight = "whitespace-nowrap rounded-[var(--radius-sm)] bg-[var(--pill-light)] px-5 py-2.5 text-sm font-medium text-ink";
const round = "grid h-10 w-10 place-items-center rounded-full";

/**
 * THE HOME PAGE, as the owner's picture has it: one photograph fills the
 * first screen with the header across its top and the serif line over its
 * left; three overlaid promise cards; this week's beans three to a row with
 * the pair under each; the origins as a mosaic of photographs. Then the two
 * things the brief adds: the monthly delivery on the one band of soft tan,
 * and what regulars say.
 */
export default function Home() {
  usePageMeta("pages.home.title", "pages.home.description");
  const beans = useCollection<Product>("products", { where: { status: "live" }, sort: "-roast_date", pageSize: 6 }).items;
  const origins = useCollection<Department>("categories", { pageSize: 12 }).items;
  const promises = useList<Promised>("home.promises");
  return (
    <>
      <Hero />

      {promises.length > 0 && (
        <section className="flex flex-col gap-4 pt-16 md:flex-row lg:gap-5">
          {promises.slice(0, 3).map((p, i) => (
            <PhotoCard key={p.href} to={p.href} image={p.image} alt="" shade={i === 2} className={`aspect-[4/5] md:aspect-[7/10] md:flex-1 ${i === 2 ? "justify-center! items-center text-center" : ""}`}>
              {i === 2 ? (
                <>
                  <T k={`home.promises.${i}.title`} as="span" className="font-display text-3xl font-semibold leading-tight lg:text-4xl" />
                  <T k={`home.promises.${i}.cta`} as="span" className={`${onPhotoLight} self-center`} />
                </>
              ) : (
                <>
                  <T k={`home.promises.${i}.title`} as="span" className="max-w-[20ch] text-xl font-medium leading-snug lg:text-[1.375rem]" />
                  <T k={`home.promises.${i}.cta`} as="span" className={onPhotoDark} />
                </>
              )}
            </PhotoCard>
          ))}
        </section>
      )}

      {beans.length > 0 && (
        <section className="pt-24">
          <SectionHead k="home.goods" />
          <Grid max={3} phone={1}>{beans.map((p) => <ProductCard key={p.id} product={p} />)}</Grid>
          <p className="mt-12 text-center">
            <Link to="/shop" data-testid="goods-all" className={`border border-[var(--accent)] ${cream}`}><T k="home.goods.more" /></Link>
          </p>
        </section>
      )}

      {origins.length > 0 && <Origins items={origins} />}

      <Monthly />

      <Reviews />
    </>
  );
}

/**
 * The hero: three photographs — the roaster, a pour-over, a phin — one at a
 * time, each with its own serif line and cream button, and the pair of round
 * arrows at the picture's bottom right. Nothing turns by itself.
 */
function Hero() {
  const slides = useList<Slide>("hero.slides").slice(0, 3);
  const prev = useContent("hero.prev");
  const next = useContent("hero.next");
  const [at, setAt] = useState(0);
  const i = Math.min(at, Math.max(slides.length - 1, 0));
  const slide = slides[i];
  return (
    <section className="relative mx-[calc(50%-50vw)] flex min-h-[34rem] flex-col justify-center overflow-hidden bg-[var(--photo-deep)] text-[var(--on-photo)] lg:h-[min(44rem,calc(100svh-1rem))]">
      {slide?.image && <Picture key={slide.image} src={slide.image} alt="" loading="eager" motion="parallax" width={1600} height={900} className="absolute inset-0 h-full w-full object-cover" />}
      <span className="absolute inset-0 bg-[linear-gradient(180deg,var(--scrim),transparent_11rem),linear-gradient(90deg,var(--scrim),transparent_90%),linear-gradient(0deg,var(--scrim),transparent_90%)] lg:bg-[linear-gradient(180deg,var(--scrim),transparent_11rem),linear-gradient(90deg,var(--scrim),var(--scrim)_18%,transparent_70%)]" />
      <SiteHeader over />
      {slide && (
        <div className="relative mx-auto w-full max-w-page px-[var(--gutter)] pt-[var(--header-h)]">
          <SplitHeading key={i} k={`hero.slides.${i}.headline`} as="h1" className="max-w-[13ch] text-[length:var(--size-h1)] leading-[1.08] [text-shadow:0_1px_3px_var(--scrim)]" />
          <T k={`hero.slides.${i}.line`} as="p" className="mt-5 max-w-[38ch] text-base leading-relaxed [text-shadow:0_1px_3px_var(--scrim),0_0_14px_var(--scrim)] lg:text-lg" />
          <Link to={slide.href} data-testid="hero-cta" data-magnetic="" className={`mt-8 ${cream} px-7 py-3 text-base`}><T k={`hero.slides.${i}.cta`} /></Link>
        </div>
      )}
      {slides.length > 1 && (
        <div className="absolute bottom-6 right-[var(--gutter)] flex items-center gap-2">
          <span className="mr-2 text-xs tabular-nums text-[var(--on-photo)]">{i + 1} / {slides.length}</span>
          <button type="button" aria-label={prev} data-testid="hero-back" onClick={() => setAt((i + slides.length - 1) % slides.length)} className={`${round} bg-[var(--pill-dark)] text-[var(--on-photo)]`}><Icon name="back" size={18} /></button>
          <button type="button" aria-label={next} data-testid="hero-next" onClick={() => setAt((i + 1) % slides.length)} className={`${round} bg-[var(--pill-dark)] text-[var(--on-photo)]`}><Icon name="next" size={18} /></button>
        </div>
      )}
    </section>
  );
}

/**
 * The origins as a mosaic: Cầu Đất tall at the left, the next two stacked at
 * its right, the rest as a row beneath — each a photograph with the origin's
 * name in the serif, its region, and a white button.
 */
function Origins({ items }: { items: Department[] }) {
  const card = (d: Department, className: string) => (
    <PhotoCard key={d.id} to={`/shop?category=${d.id}`} image={d.image} alt={d.name} record={`categories:${d.id}`} testid={`collection-${d.id}`} className={className}>
      <span className="flex flex-col gap-1">
        <span className="font-display text-3xl font-semibold tracking-tight lg:text-4xl">{d.name}</span>
        {d.region && <span className="text-sm opacity-90">{d.region}</span>}
      </span>
      <T k="home.collections.cta" as="span" className={onPhotoLight} />
    </PhotoCard>
  );
  const [first, ...rest] = items;
  const side = rest.slice(0, 2);
  const more = rest.slice(2);
  return (
    <section id="origins" className="pt-24">
      <SectionHead k="home.collections" />
      <div className="flex flex-col gap-4 lg:h-[36rem] lg:flex-row">
        {card(first, "aspect-[4/5] lg:aspect-auto lg:w-1/2")}
        {side.length > 0 && (
          <div className="flex flex-col gap-4 lg:w-1/2">
            {side.map((d) => card(d, "aspect-[3/2] lg:aspect-auto lg:flex-1"))}
          </div>
        )}
      </div>
      {more.length > 0 && (
        <div className="mt-4"><Grid count={more.length} max={3} phone={1}>{more.map((d) => card(d, "aspect-[2/1]"))}</Grid></div>
      )}
    </section>
  );
}

/**
 * The monthly delivery, on the one band of soft tan the template keeps for a
 * single section: its centred head, then the photograph beside the three
 * terms that matter (the discount, the day it leaves, cash at the door) and
 * the pair of buttons.
 */
function Monthly() {
  const terms = useTerms();
  const zalo = useContent("contact.zalo");
  if (!terms) return null;
  const fact = "flex items-center gap-4 border-t border-line py-4";
  return (
    <section className="mt-24 rounded bg-[var(--accent-soft)] px-6 py-16 lg:px-12 lg:py-20">
      <SectionHead k="home.monthly" />
      <div className="flex flex-col gap-10 lg:flex-row lg:items-stretch lg:gap-14">
        <div className="relative aspect-[3/2] overflow-hidden rounded lg:aspect-auto lg:w-7/12">
          <Picture src="/images/monthly-band.jpg" alt="" width={1200} height={800} className="absolute inset-0 h-full w-full object-cover" />
        </div>
        <div className="flex flex-col justify-center lg:w-5/12">
          <ul data-record="shop:hat-moc" className="border-b border-line">
            <li className={fact}><span className="w-24 shrink-0 font-display text-4xl font-semibold tabular-nums text-accent">{terms.sub_discount}%</span><T k="home.monthly.off" className="text-ink" /></li>
            <li className={fact}><span className="w-24 shrink-0 font-display text-4xl font-semibold tabular-nums text-accent">{terms.sub_ship_day}</span><span className="text-ink"><T k="home.monthly.day" /> {terms.sub_ship_day} <T k="home.monthly.of_month" /></span></li>
            <li className={fact}><span className="grid w-24 shrink-0 text-accent"><Icon name="cash" size={32} /></span><T k="home.monthly.cash" className="text-ink" /></li>
          </ul>
          <div className="mt-8 flex flex-wrap gap-3">
            {zalo && <a href={`https://zalo.me/${digits(zalo)}`} target="_blank" rel="noreferrer" className={`${cream} bg-ground`}><T k="home.monthly.ask" /></a>}
            <Link to="/subscribe" data-testid="home-subscribe" className={brown}><T k="home.monthly.cta" /></Link>
          </div>
        </div>
      </div>
    </section>
  );
}

/**
 * What regulars say: three at a time, turned with the template's round arrow
 * pair, under the roastery's average and its count — both worked out from
 * these same reviews, so they agree with every bean's own.
 */
function Reviews() {
  const { items, total } = useCollection<Review>("reviews", { sort: "-date", pageSize: 30 });
  const beans = useCollection<Product>("products", { pageSize: 50 }).items;
  const stats = useReviewStats();
  const prev = useContent("home.reviews.prev");
  const next = useContent("home.reviews.next");
  const [page, setPage] = useState(0);
  const per = 3;
  const pages = Math.max(1, Math.ceil(items.length / per));
  const shown = items.slice(page * per, page * per + per);
  if (total === 0) return null;
  return (
    <section className="pt-24">
      <SectionHead k="home.reviews" />
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <p data-testid="reviews-average" className="flex items-center gap-3 text-sm text-ink-soft">
          <span className="font-display text-3xl font-semibold tabular-nums text-ink">{stats.average.toFixed(1)}</span>
          <Rating value={stats.average} />
          <span><T k="home.reviews.average" /> <span className="tabular-nums">{stats.count}</span> <T k="home.reviews.count" /></span>
        </p>
        <div className="flex items-center gap-2">
          <button type="button" aria-label={prev} onClick={() => setPage((page + pages - 1) % pages)} className={`${round} border border-line text-ink hover:bg-surface`}><Icon name="back" size={18} /></button>
          <button type="button" aria-label={next} onClick={() => setPage((page + 1) % pages)} className={`${round} bg-accent text-accent-ink`}><Icon name="next" size={18} /></button>
        </div>
      </div>
      <Grid count={shown.length} max={3} phone={1}>
        {shown.map((r) => {
          const bean = beans.find((b) => b.id === r.product);
          return (
            <figure key={r.id} data-record={`reviews:${r.id}`} className="flex h-full flex-col gap-4 rounded bg-surface p-6 lg:p-7">
              <Rating value={r.rating} />
              <blockquote className="text-base leading-relaxed text-ink">“{r.text}”</blockquote>
              <figcaption className="mt-auto flex items-end justify-between gap-4 border-t border-line pt-4 text-sm">
                <span><span className="font-medium text-ink">{r.name}</span>{r.district && <span className="text-ink-soft"> · {r.district}</span>}
                  {bean && <Link to={`/shop/${bean.id}`} className="block text-ink-soft underline-offset-4 hover:underline">{bean.name}</Link>}</span>
                <span className="shrink-0 tabular-nums text-ink-soft">{formatDate(r.date)}</span>
              </figcaption>
            </figure>
          );
        })}
      </Grid>
    </section>
  );
}
