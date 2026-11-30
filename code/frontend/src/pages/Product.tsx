import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { T, useContent } from "../editable";
import { usePageMeta } from "../seo";
import { useCollection, useRecord } from "../data";
import { addToCart } from "../lib/cart";
import { formatDate, formatPrice } from "../lib/format";
import { GRINDS, SIZES, picturesOf, priceFor, useReviewStats, useTerms, type Department, type Grind, type Product as Bean, type Review, type Size } from "../lib/shop";
import Chips from "../components/Chips";
import Grid from "../components/Grid";
import Icon from "../components/Icon";
import ProductCard, { brown, cream } from "../components/ProductCard";
import ProductGallery from "../components/ProductGallery";
import ProductTabs from "../components/ProductTabs";
import QuantityStepper from "../components/QuantityStepper";
import Rating from "../components/Rating";
import RoastScale from "../components/RoastScale";
import SectionHead from "../components/SectionHead";

/** The words for each grind and size, from content.json. */
function useWords() {
  return {
    sizes: { "250g": useContent("pages.product.sizes.250g"), "500g": useContent("pages.product.sizes.500g") } as Record<Size, string>,
    grinds: {
      whole: useContent("pages.product.grinds.whole"),
      phin: useContent("pages.product.grinds.phin"),
      "pour-over": useContent("pages.product.grinds.pour-over"),
      espresso: useContent("pages.product.grinds.espresso"),
    } as Record<Grind, string>,
  };
}

/**
 * ONE BEAN, and everything somebody deciding on it asks. Left, its pictures
 * on the cream tile, looked into under the pointer. Right, in the order a
 * coffee buyer reads: where it is from, THE PRICE ABOVE THE NAME (changing
 * with the bag size), the roast date and the roast scale, the tasting notes,
 * the size and the grind as chips, how many, and the pair. Under both, the
 * figures a cupper compares by as one row, the longer answers on tabs, and
 * more from this week's roast.
 */
export default function Product() {
  usePageMeta("pages.shop.title", "pages.shop.description");
  const { id } = useParams();
  const { item } = useRecord<Bean>("products", id);
  const origins = useCollection<Department>("categories", { pageSize: 24 }).items;
  if (!item) {
    return (
      <div className="flex flex-col items-center gap-6 py-24 text-center">
        <T k="pages.product.missing" as="h1" className="text-[length:var(--size-h1)] leading-tight text-ink" />
        <Link to="/shop" className={brown}><T k="pages.product.back" /></Link>
      </div>
    );
  }
  const origin = origins.find((d) => d.id === item.category);
  return (
    <div className="pt-8">
      <nav aria-label="Breadcrumb" className="mb-6 flex items-center gap-1.5 text-sm text-ink-soft">
        <Link to="/shop" className="hover:text-ink"><T k="pages.shop.crumb" /></Link>
        {origin && (<><Icon name="next" size={14} /><Link to={`/shop?category=${origin.id}`} className="hover:text-ink">{origin.name}</Link></>)}
        <Icon name="next" size={14} /><span className="text-ink">{item.name}</span>
      </nav>

      <section className="flex flex-col gap-10 lg:flex-row lg:gap-14">
        <div className="lg:w-1/2">
          <ProductGallery images={picturesOf(item)} alt={item.name} aspect="1/1" className="h-full" />
        </div>
        <BuyPanel item={item} origin={origin} />
      </section>

      <Figures item={item} />
      <BeanTabs item={item} />

      <Related exclude={item.id} />
    </div>
  );
}

/** Three more beans from this week's roast, the freshest first. */
function Related({ exclude }: { exclude: string }) {
  const items = useCollection<Bean>("products", { where: { status: "live" }, sort: "-roast_date", pageSize: 4 }).items
    .filter((p) => p.id !== exclude).slice(0, 3);
  if (items.length < 3) return null;
  return (
    <section className="pt-24">
      <SectionHead k="pages.product.related" />
      <Grid count={items.length} max={3} phone={1}>{items.map((p) => <ProductCard key={p.id} product={p} />)}</Grid>
    </section>
  );
}

/** The right half of the first screen: price above name, the choices, the pair. */
function BuyPanel({ item, origin }: { item: Bean; origin?: Department }) {
  const navigate = useNavigate();
  const words = useWords();
  const processWord = useContent(`pages.shop.processes.${item.process ?? "washed"}`);
  const [size, setSize] = useState<Size>("250g");
  const [grind, setGrind] = useState<Grind>("whole");
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);
  const stock = item.stock ?? 0;
  const out = stock <= 0;
  const price = priceFor(item, size);
  const buy = () => {
    addToCart({ id: item.id, name: item.name, price, image: item.image, variant: `${words.sizes[size]} · ${words.grinds[grind]}` }, qty);
    setAdded(true);
  };
  return (
    <div className="flex flex-col gap-5 lg:w-1/2">
      <p className="flex flex-wrap items-center gap-2 text-xs">
        {origin && <Link to={`/shop?category=${origin.id}`} className="rounded-full bg-surface px-3 py-1 text-ink-soft hover:text-ink">{origin.name} · {origin.region}</Link>}
        <span className="rounded-full bg-surface px-3 py-1 text-ink-soft">{processWord}</span>
      </p>
      <div data-record={`products:${item.id}`}>
        <p data-testid="product-price" className="font-display text-5xl font-semibold tabular-nums tracking-tight text-ink">{formatPrice(price)}</p>
        <h1 data-testid="product-name" className="mt-2 text-[length:var(--size-h2)] leading-[1.1] text-ink">{item.name}</h1>
        <p className="mt-2 text-sm text-ink-soft">{item.fact}</p>
      </div>
      <Standing item={item} />
      <p className="border-y border-line py-3 font-display text-xl text-ink">{(item.notes ?? []).join(" · ")}</p>
      <Chips label={<T k="pages.product.size" />} testid="size" value={size} onChange={(v) => setSize(v as Size)}
        options={SIZES.map((s) => ({ value: s, label: words.sizes[s], sub: formatPrice(priceFor(item, s)) }))} />
      <Chips label={<T k="pages.product.grind" />} testid="grind" value={grind} onChange={(v) => setGrind(v as Grind)}
        options={GRINDS.map((g) => ({ value: g, label: words.grinds[g] }))} />
      <StockLine stock={stock} />
      <div className="flex flex-wrap items-center gap-3">
        <QuantityStepper value={qty} onChange={setQty} max={Math.max(1, Math.min(10, stock))} />
        <button type="button" onClick={buy} disabled={out} data-testid="product-add" className={`flex-1 gap-2 py-3.5 text-base disabled:opacity-50 ${cream}`}>
          <Icon name={added ? "check" : "cart"} size={18} />
          <T k={added ? "pages.product.added" : "pages.product.add"} />
        </button>
        <button type="button" onClick={() => { buy(); navigate("/checkout"); }} disabled={out} data-testid="product-buy" className={`flex-1 py-3.5 text-base disabled:opacity-50 ${brown}`}>
          <T k="pages.product.buy" />
        </button>
      </div>
      <Promises />
    </div>
  );
}

/**
 * Its rating, its roast and the day it was roasted, on one line. The rating
 * and its count are the bean's own reviews — the ones its Reviews tab lists —
 * so the two can never say different things; a bean nobody has reviewed
 * shows no stars at all.
 */
function Standing({ item }: { item: Bean }) {
  const { average, count } = useReviewStats(item.id);
  return (
    <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-ink">
      {count > 0 && (
        <span data-testid="product-rating" className="flex items-center gap-2"><Rating value={average} /><span className="tabular-nums">{average.toFixed(1)}</span>
          <span className="text-ink-soft">· <span className="tabular-nums">{count}</span> <T k={count === 1 ? "pages.product.review" : "pages.product.reviews"} /></span></span>
      )}
      <RoastScale roast={item.roast} />
      <span className="flex items-center gap-2 text-ink-soft"><Icon name="date" size={16} /><T k="pages.product.roasted" /> <span className="tabular-nums text-ink">{formatDate(item.roast_date)}</span></span>
    </div>
  );
}

/** Fresh, a few left, or sold out until the next roast day. */
function StockLine({ stock }: { stock: number }) {
  const terms = useTerms();
  if (stock <= 0) {
    return (
      <p className="flex items-center gap-2 text-sm text-danger">
        <Icon name="alert" size={18} /><T k="pages.product.out" />
        {terms && <span className="text-ink-soft">· <T k="pages.product.next_roast" /> {terms.roast_days}</span>}
      </p>
    );
  }
  return (
    <p className="flex items-center gap-2 text-sm text-ink">
      <Icon name="fresh" size={18} className="text-accent" /><T k={stock < 10 ? "pages.product.low" : "pages.product.in_stock"} />
    </p>
  );
}

/** Delivery, cash at the door and the free-delivery threshold, from shop.json. */
function Promises() {
  const terms = useTerms();
  if (!terms) return null;
  return (
    <ul data-record="shop:hat-moc" className="flex flex-col gap-2.5 rounded bg-surface p-5 text-sm text-ink">
      <li className="flex items-center gap-3"><Icon name="shipping" size={18} className="text-ink-soft" /><span><T k="pages.product.delivery" /> {terms.delivery_days}</span></li>
      <li className="flex items-center gap-3"><Icon name="cash" size={18} className="text-ink-soft" /><T k="pages.product.cod" /></li>
      <li className="flex items-center gap-3"><Icon name="gift" size={18} className="text-ink-soft" /><span><T k="pages.product.free_from" /> <span className="tabular-nums">{formatPrice(terms.free_over)}</span></span></li>
    </ul>
  );
}

/** What a cupper compares by, as one row of figures under a centred head. */
function Figures({ item }: { item: Bean }) {
  const processWord = useContent(`pages.shop.processes.${item.process ?? "washed"}`);
  const roastWord = useContent(`pages.shop.roasts.${item.roast}`);
  const figures = ([
    ["pages.product.spec_altitude", item.altitude],
    ["pages.product.spec_variety", item.variety],
    ["pages.product.spec_process", processWord],
    ["pages.product.spec_roast", roastWord],
    ["pages.product.spec_roast_date", formatDate(item.roast_date)],
  ] as const).filter(([, v]) => Boolean(v));
  return (
    <section className="pt-24">
      <SectionHead k="pages.product.figures" />
      <Grid count={figures.length} max={5} phone={2}>
        {figures.map(([k, v]) => (
          <div key={k} className="h-full border-t-2 border-accent pt-4">
            <T k={k} as="p" className="text-xs uppercase tracking-wider text-ink-soft" />
            <p className="mt-2 font-display text-2xl font-semibold leading-tight text-ink">{v}</p>
          </div>
        ))}
      </Grid>
      <p className="mt-8 flex items-center justify-center gap-2 text-sm text-ink-soft"><Icon name="address" size={16} /><T k="pages.product.spec_producer" />: <span className="text-ink">{item.producer}</span></p>
    </section>
  );
}

/** The longer answers: about it, how to brew it, keeping it, delivery, reviews. */
function BeanTabs({ item }: { item: Bean }) {
  const terms = useTerms();
  const { items: reviews, total } = useCollection<Review>("reviews", { where: { product: item.id }, sort: "-date", pageSize: 20 });
  return (
    <ProductTabs className="mx-auto mt-16 max-w-3xl" tabs={[
      { label: <T k="pages.product.tab_about" />, content: <p className="max-w-[65ch] leading-relaxed">{item.description}</p> },
      { label: <T k="pages.product.tab_brew" />, content: (
        <div className="flex max-w-[65ch] flex-col gap-3 leading-relaxed">
          <p className="flex flex-wrap items-center gap-2"><T k="pages.product.spec_best" className="text-ink-soft" />{(item.brew ?? []).map((b) => <span key={b} className="rounded-full bg-surface px-3 py-1 text-sm">{b}</span>)}</p>
          <p>{item.recipe}</p>
        </div>
      ) },
      { label: <T k="pages.product.tab_keep" />, content: <T k="pages.product.keep" as="p" className="max-w-[65ch] leading-relaxed" /> },
      { label: <T k="pages.product.tab_delivery" />, content: terms ? (
        <ul className="flex max-w-[65ch] list-disc flex-col gap-2 pl-5 leading-relaxed">
          <li>{terms.cutoff}</li><li>{terms.cancel_window}</li><li>{terms.sold_out}</li>
        </ul>
      ) : null },
      { label: <><T k="pages.product.tab_reviews" /> <span data-testid="reviews-tab-count" className="tabular-nums">({total})</span></>, content: <ReviewList reviews={reviews} /> },
    ]} />
  );
}

function ReviewList({ reviews }: { reviews: Review[] }) {
  if (reviews.length === 0) return <T k="pages.product.no_reviews" as="p" />;
  return (
    <ul className="flex flex-col divide-y divide-line">
      {reviews.map((r) => (
        <li key={r.id} data-record={`reviews:${r.id}`} className="flex flex-col gap-2 py-4">
          <span className="flex items-center justify-between gap-4"><Rating value={r.rating} /><span className="text-sm tabular-nums text-ink-soft">{formatDate(r.date)}</span></span>
          <p className="max-w-[65ch] leading-relaxed">“{r.text}”</p>
          <p className="text-sm text-ink-soft">{r.name} · {r.district}</p>
        </li>
      ))}
    </ul>
  );
}
