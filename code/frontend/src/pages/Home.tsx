import { useState } from "react";
import { Link } from "react-router-dom";
import { T, useList } from "../editable";
import { usePageMeta } from "../seo";
import { useCollection } from "../data";
import { Picture } from "../picture";
import type { Department, Product, Promise as Promised, Slide } from "../lib/shop";
import Grid from "../components/Grid";
import Icon from "../components/Icon";
import PhotoCard from "../components/PhotoCard";
import ProductCard, { cream } from "../components/ProductCard";
import SectionHead from "../components/SectionHead";
import SiteHeader from "../components/SiteHeader";

const onPhotoDark = "rounded-[var(--radius-sm)] bg-[var(--pill-dark)] px-5 py-2.5 text-sm font-medium text-[var(--on-photo)]";
const onPhotoLight = "rounded-[var(--radius-sm)] bg-[var(--pill-light)] px-5 py-2.5 text-sm font-medium text-ink";

/**
 * THE HOME PAGE. One photograph fills the first screen, brown throughout,
 * with the header across its top in cream and the serif line over its left;
 * under it three promises, each a photograph with its words laid on it; then
 * the goods, three to a row, under a centred head; then the collections as a
 * mosaic of photographs.
 *
 * Every heading is centred and every heading is the serif. A band with
 * nothing in it is not drawn.
 */
export default function Home() {
  usePageMeta("pages.home.title", "pages.home.description");
  const products = useCollection<Product>("products", { where: { status: "live" }, pageSize: 6 }).items;
  const departments = useCollection<Department>("categories", { pageSize: 12 }).items;
  const promises = useList<Promised>("home.promises");
  return (
    <>
      <Hero />

      {promises.length > 0 && (
        <section className="flex flex-col gap-4 pt-16 md:flex-row lg:gap-5">
          {promises.slice(0, 3).map((p, i) => (
            <PhotoCard key={p.title} to={p.href} image={p.image} alt="" className="aspect-[4/5] md:aspect-[7/10] md:flex-1">
              <T k={`home.promises.${i}.title`} as="span" className="max-w-[18ch] text-xl font-medium leading-snug lg:text-[1.375rem]" />
              <T k={`home.promises.${i}.cta`} as="span" className={i === 2 ? onPhotoLight : onPhotoDark} />
            </PhotoCard>
          ))}
        </section>
      )}

      {products.length > 0 && (
        <section className="pt-20">
          <SectionHead k="home.goods" />
          <Grid max={3} phone={1}>{products.map((p) => <ProductCard key={p.id} product={p} />)}</Grid>
          <p className="mt-12 text-center">
            <Link to="/shop" data-testid="goods-all" className={`inline-block border border-[var(--accent)] ${cream}`}><T k="home.goods.more" /></Link>
          </p>
        </section>
      )}

      {departments.length > 0 && <Collections items={departments} />}
    </>
  );
}

/**
 * The hero: up to three photographs, one at a time, each with its own serif
 * line and cream button — and the pair of round arrows at the picture's
 * bottom right, which is how the next one is reached. Nothing turns by
 * itself, and with one photograph there are no arrows to press.
 */
function Hero() {
  const slides = useList<Slide>("hero.slides").slice(0, 3);
  const [at, setAt] = useState(0);
  const i = Math.min(at, Math.max(slides.length - 1, 0));
  const slide = slides[i];
  const round = "grid h-9 w-9 place-items-center rounded-full bg-[var(--pill-dark)] text-[var(--on-photo)]";
  return (
    <section className="relative mx-[calc(var(--gutter)*-1)] flex min-h-[34rem] flex-col justify-center overflow-hidden bg-[var(--photo-deep)] text-[var(--on-photo)] lg:h-[42rem]">
      {slide?.image && <Picture key={slide.image} src={slide.image} alt="" loading="eager" motion="parallax" width={1600} height={900} className="absolute inset-0 h-full w-full object-cover" />}
      {/* The header's words, the phone's heading (full width, so carried from
          below) and, from 1024px, the reading side — each has a scrim. */}
      <span className="absolute inset-0 bg-[linear-gradient(180deg,var(--scrim),transparent_11rem),linear-gradient(0deg,var(--scrim),transparent_90%)] lg:bg-[linear-gradient(180deg,var(--scrim),transparent_11rem),linear-gradient(90deg,var(--scrim),transparent_60%)]" />
      <SiteHeader over />
      {slide && (
        <div className="relative mx-auto w-full max-w-page px-[var(--gutter)] pt-[var(--header-h)]">
          <T key={i} k={`hero.slides.${i}.headline`} as="h1" className="max-w-[13ch] text-[length:var(--size-h1)] leading-[1.08]" />
          <Link to={slide.href} data-testid="hero-cta" data-magnetic="" className={`mt-8 inline-block ${cream}`}><T k={`hero.slides.${i}.cta`} /></Link>
        </div>
      )}
      {slides.length > 1 && (
        <div className="absolute bottom-6 right-[var(--gutter)] flex items-center gap-2">
          <button type="button" aria-label="Previous photograph" data-testid="hero-back" onClick={() => setAt((i + slides.length - 1) % slides.length)} className={round}><Icon name="back" size={18} /></button>
          <button type="button" aria-label="Next photograph" data-testid="hero-next" onClick={() => setAt((i + 1) % slides.length)} className={round}><Icon name="next" size={18} /></button>
        </div>
      )}
    </section>
  );
}

/**
 * The collections as a mosaic: the first tall at the left, the next two
 * stacked at its right, and any more as a row beneath — each a photograph
 * with the collection's name in the serif and a white button on it.
 */
function Collections({ items }: { items: Department[] }) {
  const card = (d: Department, className: string) => (
    <PhotoCard key={d.id} to={`/shop?category=${d.id}`} image={d.image} alt={d.name} record={`categories:${d.id}`} testid={`collection-${d.id}`} className={className}>
      <span className="font-display text-3xl font-semibold tracking-tight">{d.name}</span>
      <T k="home.collections.cta" as="span" className={onPhotoLight} />
    </PhotoCard>
  );
  const [first, ...rest] = items;
  const side = rest.slice(0, 2);
  const more = rest.slice(2);
  return (
    <section className="pt-24">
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
        <div className="mt-4"><Grid max={3} phone={1}>{more.map((d) => card(d, "aspect-[3/2]"))}</Grid></div>
      )}
    </section>
  );
}
