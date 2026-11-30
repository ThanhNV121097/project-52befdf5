import { Link, useNavigate } from "react-router-dom";
import { T, useContent } from "../editable";
import ProductImage from "./ProductImage";
import RoastScale from "./RoastScale";
import { useCollection } from "../data";
import { addToCart } from "../lib/cart";
import { formatPrice } from "../lib/format";
import type { Department, Product } from "../lib/shop";

export const cream = "inline-flex items-center justify-center whitespace-nowrap rounded-[var(--radius-sm)] bg-surface px-5 py-2.5 text-sm font-medium text-ink hover:opacity-90";
export const brown = "inline-flex items-center justify-center whitespace-nowrap rounded-[var(--radius-sm)] bg-accent px-5 py-2.5 text-sm font-medium text-accent-ink hover:opacity-90";

/**
 * A BEAN, AS THIS LOOK SHOWS ONE: its photograph on a pale tile (the second
 * picture under the pointer), then THE PRICE ABOVE THE NAME — the 250 g bag,
 * large, with the origin as a small chip at its right — the name, the
 * flavour notes, the roast scale, and THE PAIR: cream puts a 250 g bag of
 * whole beans in the bag, brown buys it now. A sold-out bean keeps its card
 * and says so instead of offering the pair.
 */
export default function ProductCard({ product }: { product: Product }) {
  const navigate = useNavigate();
  const origins = useCollection<Department>("categories", { pageSize: 24 }).items;
  const origin = origins.find((d) => d.id === product.category)?.name;
  const size = useContent("pages.product.sizes.250g");
  const grind = useContent("pages.product.grinds.whole");
  const out = (product.stock ?? 0) <= 0;
  const line = { id: product.id, name: product.name, price: product.price, image: product.image, variant: `${size} · ${grind}` };
  return (
    <article data-record={`products:${product.id}`} data-tilt="" className="flex h-full flex-col">
      <Link to={`/shop/${product.id}`} data-testid={`card-${product.id}`} className="group block">
        <ProductImage src={product.image} hover={product.image_back} alt={product.name} aspect="1/1" />
        <span className="mt-5 flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
          <span className="text-2xl font-semibold tabular-nums tracking-tight text-ink">{formatPrice(product.price)}</span>
          {origin && <span className="rounded-full bg-surface px-2.5 py-0.5 text-[0.6875rem] text-ink-soft">{origin}</span>}
        </span>
        <span className="mt-2 block text-base font-medium text-ink underline-offset-4 group-hover:underline">{product.name}</span>
        <span className="mt-1 block text-sm leading-relaxed text-ink-soft">{(product.notes ?? []).join(" · ")}</span>
      </Link>
      <RoastScale roast={product.roast} className="mt-3" />
      <div className="mt-auto flex gap-3 pt-5">
        {out ? (
          <Link to={`/shop/${product.id}`} className={`flex-1 border border-line ${cream} bg-ground text-ink-soft`}>
            <T k="home.sold_out" />
          </Link>
        ) : (
          <>
            <button type="button" data-testid={`add-${product.id}`} onClick={() => addToCart(line)} className={`flex-1 ${cream}`}>
              <T k="home.add" />
            </button>
            <button type="button" data-testid={`buy-${product.id}`} onClick={() => { addToCart(line); navigate("/checkout"); }} className={`flex-1 ${brown}`}>
              <T k="home.buy" />
            </button>
          </>
        )}
      </div>
    </article>
  );
}
