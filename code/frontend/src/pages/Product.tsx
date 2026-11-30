import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { T, useContent } from "../editable";
import { usePageMeta } from "../seo";
import { useCollection, useRecord } from "../data";
import { addToCart } from "../lib/cart";
import { formatDate, formatPrice } from "../lib/format";
import { GRINDS, SIZES, picturesOf, priceFor, useTerms, type Department, type Grind, type Product as Bean, type Review, type Size } from "../lib/shop";
import Chips from "../components/Chips";
import Icon from "../components/Icon";
import ProductCard, { brown, cream } from "../components/ProductCard";
import ProductGallery from "../components/ProductGallery";
import ProductTabs from "../components/ProductTabs";
import QuantityStepper from "../components/QuantityStepper";
import Rating from "../components/Rating";
import RelatedRow from "../components/RelatedRow";
import RoastScale from "../components/RoastScale";
import SectionHead from "../components/SectionHead";

/**
 * ONE BEAN, and everything somebody deciding on it asks. Left, its pictures
 * on the cream tile, looked into under the pointer. Right, in the order a
 * coffee buyer reads: where it is from, THE PRICE ABOVE THE NAME (changing
 * with the bag size), the roast date and the roast scale, the tasting notes,
 * the size and the grind as chips, how many, and the pair. Under both, the
 * figures a cupper compares by as one row, the longer answers on tabs, and
 * more from the same hills.
 */
export default function Product() {
  usePageMeta("pages.shop.title", "pages.shop.description");
  const { id } = useParams();
  const navigate = useNavigate();
  const { item } = useRecord<Bean>("products", id);
  const origins = useCollection<Department>("categories", { pageSize: 24 }).items;
  const reviews = useCollection<Review>("reviews", { where: { product: id }, sort: "-date", pageSize: 20 }).items;
  const terms = useTerms();
  const [size, setSize] = useState<Size>("250g");
  const [grind, setGrind] = useState<Grind>("whole");
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);
  const sizeWords = { "250g": useContent("pages.product.sizes.250g"), "500g": useContent("pages.product.sizes.500g") };
  const grindWords: Record<Grind, string> = {
    whole: useContent("pages.product.grinds.whole"),
    phin: useContent("pages.product.grinds.phin"),
    "pour-over": useContent("pages.product.grinds.pour-over"),
    espresso: useContent("pages.product.grinds.espresso"),
  };
  const processWord = useContent(`pages.shop.processes.${item?.process ?? "washed"}`);
  const roastWord = useContent(`pages.shop.roasts.${item?.roast ?? "medium"}`);
  if (!item) {
    return (
      <div className="flex flex-col items-center gap-6 py-24 text-center">
        <T k="pages.product.missing" as="h1" className="text-[length:var(--size-h1)] leading-tight text-ink" />
        <Link to="/shop" className={brown}><T k="pages.product.back" /></Link>
      </div>
    );
  }
  const origin = origins.find((d) => d.id === item.category);
  const stock = item.stock ?? 0;
  const out = stock <= 0;
  const price = priceFor(item, size);
  const variant = `${sizeWords[size]} · ${grindWords[grind]}`;
  const buy = () => {
    addToCart({ id: item.id, name: item.name, price, image: item.image, variant }, qty);
    setAdded(true);
  };
  const figures: [string, string | undefined][] = [
    ["pages.product.spec_altitude", item.altitude],
    ["pages.product.spec_variety", item.variety],
    ["pages.product.spec_process", processWord],
    ["pages.product.spec_roast", roastWord],
    ["pages.product.spec_roast_date", formatDate(item.roast_date)],
  ];
  return (
    <div className="pt-8">
      <nav aria-label="Breadcrumb" className="mb-6 flex items-center gap-1.5 text-sm text-ink-soft">
        <Link to="/shop" className="hover:text-ink"><T k="pages.shop.crumb" /></Link>
        {origin && (<><Icon name="next" size={14} /><Link to={`/shop?category=${origin.id}`} className="hover:text-ink">{origin.name}</Link></>)}
        <Icon name="next" size={14} /><span className="text-ink">{item.name}</span>
      </nav>

      <section className="flex flex-col gap-10 lg:flex-row lg:gap-14">
        <div className="lg:w-1/2">
          <ProductGallery images={picturesOf(item)} alt={item.name} aspect="1/1" />
        </div>
        <div data-record={`products:${item.id}`} className="flex flex-col gap-5 lg:w-1/2">
          <p className="flex flex-wrap items-center gap-2 text-xs">
            {origin && <Link to={`/shop?category=${origin.id}`} className="rounded-full bg-surface px-3 py-1 text-ink-soft hover:text-ink">{origin.name}{origin.region ? ` · ${origin.region}` : ""}</Link>}
            <span className="rounded-full bg-surface px-3 py-1 text-ink-soft">{processWord}</span>
          </p>
          <div>
            <p data-testid="product-price" className="font-display text-5xl font-semibold tabular-nums tracking-tight text-ink">{formatPrice(price)}</p>
            <h1 data-testid="product-name" className="mt-2 text-[length:var(--size-h2)] leading-[1.1] text-ink">{item.name}</h1>
            {item.fact && <p className="mt-2 text-sm text-ink-soft">{item.fact}</p>}
          </div>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-ink">
            {item.rating !== undefined && (
              <span className="flex items-center gap-2"><Rating value={item.rating} /><span className="tabular-nums">{item.rating.toFixed(1)}</span>
                <span className="text-ink-soft">· <span className="tabular-nums">{item.review_count ?? 0}</span> <T k="pages.product.reviews" /></span></span>
            )}
            <RoastScale roast={item.roast} />
            {item.roast_date && <span className="flex items-center gap-2 text-ink-soft"><Icon name="date" size={16} /><T k="pages.product.roasted" /> <span className="tabular-nums text-ink">{formatDate(item.roast_date)}</span></span>}
          </div>
          {item.notes && item.notes.length > 0 && (
            <p className="border-y border-line py-3 font-display text-xl text-ink">{item.notes.join(" · ")}</p>
          )}
          <Chips label={<T k="pages.product.size" />} testid="size" value={size} onChange={(v) => setSize(v as Size)}
            options={SIZES.map((s) => ({ value: s, label: sizeWords[s], sub: formatPrice(priceFor(item, s)) }))} />
          <Chips label={<T k="pages.product.grind" />} testid="grind" value={grind} onChange={(v) => setGrind(v as Grind)}
            options={GRINDS.map((g) => ({ value: g, label: grindWords[g] }))} />
          <p className={`flex items-center gap-2 text-sm ${out ? "text-danger" : "text-ink"}`}>
            <Icon name={out ? "alert" : "fresh"} size={18} className={out ? "" : "text-accent"} />
            <T k={out ? "pages.product.out" : stock < 10 ? "pages.product.low" : "pages.product.in_stock"} />
            {out && terms && <span className="text-ink-soft">· <T k="pages.product.next_roast" /> {terms.roast_days}</span>}
          </p>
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
          {terms && (
            <ul data-record="shop:hat-moc" className="flex flex-col gap-2.5 rounded bg-surface p-5 text-sm text-ink">
              <li className="flex items-center gap-3"><Icon name="shipping" size={18} className="text-ink-soft" /><span><T k="pages.product.delivery" /> {terms.delivery_days}</span></li>
              <li className="flex items-center gap-3"><Icon name="cash" size={18} className="text-ink-soft" /><T k="pages.product.cod" /></li>
              <li className="flex items-center gap-3"><Icon name="gift" size={18} className="text-ink-soft" /><span><T k="pages.product.free_from" /> <span className="tabular-nums">{formatPrice(terms.free_over)}</span></span></li>
            </ul>
          )}
        </div>
      </section>

      <section className="pt-24">
        <SectionHead k="pages.product.figures" />
        <dl className="grid grid-cols-2 border-t border-line md:grid-cols-3 lg:grid-cols-5">
          {figures.filter(([, v]) => v).map(([k, v]) => (
            <div key={k} className="border-b border-line px-1 py-6 lg:border-b-0 lg:border-r lg:px-6 lg:last:border-r-0">
              <dt className="text-xs uppercase tracking-wider text-ink-soft"><T k={k} /></dt>
              <dd className="mt-2 font-display text-2xl font-semibold leading-tight text-ink">{v}</dd>
            </div>
          ))}
        </dl>
        {item.producer && (
          <p className="mt-6 flex items-center justify-center gap-2 text-sm text-ink-soft"><Icon name="address" size={16} /><T k="pages.product.spec_producer" />: <span className="text-ink">{item.producer}</span></p>
        )}
      </section>

      <ProductTabs className="mx-auto mt-16 max-w-3xl" tabs={[
        { label: <T k="pages.product.tab_about" />, content: <p className="max-w-[65ch] leading-relaxed">{item.description}</p> },
        { label: <T k="pages.product.tab_brew" />, content: (
          <div className="flex max-w-[65ch] flex-col gap-3 leading-relaxed">
            {item.brew && item.brew.length > 0 && <p className="flex flex-wrap items-center gap-2"><T k="pages.product.spec_best" className="text-ink-soft" />{item.brew.map((b) => <span key={b} className="rounded-full bg-surface px-3 py-1 text-sm">{b}</span>)}</p>}
            <p>{item.recipe}</p>
          </div>
        ) },
        { label: <T k="pages.product.tab_keep" />, content: <T k="pages.product.keep" as="p" className="max-w-[65ch] leading-relaxed" /> },
        { label: <T k="pages.product.tab_delivery" />, content: terms ? (
          <ul className="flex max-w-[65ch] flex-col gap-2 leading-relaxed">
            <li>{terms.cutoff}</li><li>{terms.cancel_window}</li><li>{terms.sold_out}</li>
          </ul>
        ) : null },
        { label: <><T k="pages.product.tab_reviews" /> <span className="tabular-nums">({reviews.length})</span></>, content: reviews.length === 0 ? <T k="pages.product.no_reviews" as="p" /> : (
          <ul className="flex flex-col divide-y divide-line">
            {reviews.map((r) => (
              <li key={r.id} data-record={`reviews:${r.id}`} className="flex flex-col gap-2 py-4">
                <span className="flex items-center justify-between gap-4"><Rating value={r.rating} /><span className="text-sm tabular-nums text-ink-soft">{formatDate(r.date)}</span></span>
                <p className="max-w-[65ch] leading-relaxed">“{r.text}”</p>
                <p className="text-sm text-ink-soft">{r.name}{r.district ? ` · ${r.district}` : ""}</p>
              </li>
            ))}
          </ul>
        ) },
      ]} />

      <RelatedRow<Bean> collection="products" exclude={item.id} where={{ category: item.category, status: "live" }} max={3} className="pt-24"
        title={<SectionHead k="pages.product.related" />}>
        {(p) => <ProductCard product={p} />}
      </RelatedRow>
    </div>
  );
}
