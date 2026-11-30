import { Link, useNavigate } from "react-router-dom";
import { T } from "../editable";
import ProductImage from "./ProductImage";
import { useCollection } from "../data";
import { addToCart } from "../lib/cart";
import { formatPrice } from "../lib/format";
import type { Department, Product } from "../lib/shop";

export const cream = "rounded-[var(--radius-sm)] bg-surface px-5 py-2.5 text-sm font-medium text-ink hover:opacity-90";
export const brown = "rounded-[var(--radius-sm)] bg-accent px-5 py-2.5 text-sm font-medium text-accent-ink hover:opacity-90";

/**
 * A PRODUCT, AS THIS LOOK SHOWS ONE: the thing alone on a pale tile, then
 * THE PRICE ABOVE THE NAME — large, with the collection as a small chip at
 * its right — the name, one or two lines about it, and under every product
 * THE PAIR: a cream button that puts it in the bag and a brown one that buys
 * it now. Three to a row.
 *
 * The price leads because here it is what people compare by; the pair is
 * under every card so nobody has to open a page to buy.
 */
export default function ProductCard({ product }: { product: Product }) {
  const navigate = useNavigate();
  const departments = useCollection<Department>("categories", { pageSize: 24 }).items;
  const collection = departments.find((d) => d.id === product.category)?.name;
  const line = { id: product.id, name: product.name, price: product.price, image: product.image };
  return (
    <article data-record={`products:${product.id}`} className="flex h-full flex-col">
      <Link to={`/shop/${product.id}`} data-testid={`card-${product.id}`} className="group block">
        <ProductImage src={product.image} hover={product.image_back} alt={product.name} aspect="1/1" />
        <span className="mt-5 flex items-center justify-between gap-3">
          <span className="text-xl font-semibold tabular-nums tracking-tight text-ink">{formatPrice(product.price)}</span>
          {collection && <span className="rounded-full bg-surface px-2.5 py-0.5 text-[0.6875rem] text-ink-soft">{collection}</span>}
        </span>
        <span className="mt-3 block text-[0.9375rem] font-medium text-ink underline-offset-4 group-hover:underline">{product.name}</span>
        <span className="mt-1.5 line-clamp-2 block min-h-[2.5em] text-xs leading-relaxed text-ink-soft">{product.fact ?? product.description}</span>
      </Link>
      <div className="mt-4 flex gap-3">
        <button type="button" data-testid={`add-${product.id}`} onClick={() => addToCart(line)} className={`flex-1 ${cream}`}>
          <T k="home.add" />
        </button>
        <button type="button" data-testid={`buy-${product.id}`} onClick={() => { addToCart(line); navigate("/checkout"); }} className={`flex-1 ${brown}`}>
          <T k="home.buy" />
        </button>
      </div>
    </article>
  );
}
