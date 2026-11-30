import { useCollection, useRecord } from "../data";

/**
 * What this roastery's records are, as the pages read them. The fields are
 * the ones src/data/schema.json declares; change both together.
 */
export type Roast = "light" | "medium" | "dark";
export type Size = "250g" | "500g";
export type Grind = "whole" | "phin" | "pour-over" | "espresso";

export const SIZES: readonly Size[] = ["250g", "500g"];
export const GRINDS: readonly Grind[] = ["whole", "phin", "pour-over", "espresso"];
export const ROASTS: readonly Roast[] = ["light", "medium", "dark"];

export interface Product {
  id: string;
  name: string;
  /** The origin's id (categories.json). */
  category: string;
  roast: Roast;
  process?: "washed" | "natural" | "honey";
  /** The 250 g bag. */
  price: number;
  price_500: number;
  /** ISO date this batch was roasted. */
  roast_date?: string;
  /** 250 g bags left; 0 is sold out until the next roast. */
  stock?: number;
  status?: string;
  fact?: string;
  notes?: string[];
  description?: string;
  brew?: string[];
  recipe?: string;
  altitude?: string;
  variety?: string;
  producer?: string;
  image?: string;
  image_back?: string;
  image_detail?: string;
}

/** An origin: where a bean grows. Stored as the scaffold's "categories". */
export interface Department {
  id: string;
  name: string;
  region?: string;
  line?: string;
  image?: string;
}

/** The roastery's own terms and figures — one record, src/data/shop.json. */
export interface Terms {
  id: string;
  delivery_fee: number;
  free_over: number;
  delivery_days: string;
  cutoff: string;
  districts: string[];
  cancel_window: string;
  sold_out: string;
  roast_days: string;
  sub_discount: number;
  sub_ship_day: number;
  sub_rules: string;
  founded: number;
  kg_per_week: number;
}

export interface Review {
  id: string;
  name: string;
  district?: string;
  rating: number;
  date: string;
  product?: string;
  text: string;
}

export interface TeamMember {
  id: string;
  name: string;
  role: string;
  line: string;
  since?: number;
}

export interface OrderLine {
  id: string;
  name: string;
  variant?: string;
  qty: number;
  price: number;
  image?: string;
}

export interface Order {
  id: string;
  placed: string;
  status: "new" | "roasting" | "out" | "delivered" | "cancelled";
  district: string;
  summary: string;
  items: OrderLine[];
  subtotal: number;
  delivery_fee: number;
  total: number;
  payment: string;
}

/** One link of the header, as content.json holds it. */
export interface NavItem {
  label: string;
  href: string;
}

/** One photograph of the hero, with its own line and button. */
export interface Slide {
  headline: string;
  cta: string;
  href: string;
  image?: string;
}

/** One of the three promises under the hero: a photograph with words on it. */
export interface Promise {
  title: string;
  cta: string;
  href: string;
  image?: string;
}

/** Every picture a bean has, the main one first. */
export function picturesOf(p: Product): string[] {
  return [p.image, p.image_back, p.image_detail].filter((s): s is string => Boolean(s));
}

/** The price of one bag of a size. */
export function priceFor(p: Product, size: Size): number {
  return size === "500g" ? p.price_500 : p.price;
}

/**
 * WHAT CUSTOMERS SAY, IN FIGURES: the average and the count, worked out from
 * the reviews themselves (src/data/reviews.json) and never typed in anywhere
 * else, so a bean's line, its Reviews tab, the home page and /about all quote
 * the same thing. Pass a bean's id for its own; leave it out for the
 * roastery's.
 */
export function useReviewStats(product?: string): { average: number; count: number } {
  const { items, total } = useCollection<Review>("reviews", { where: product ? { product } : {}, pageSize: 1000 });
  const sum = items.reduce((s, r) => s + (r.rating ?? 0), 0);
  return { average: items.length > 0 ? sum / items.length : 0, count: total };
}

/** The roastery's terms, from src/data/shop.json. */
export function useTerms(): Terms | undefined {
  return useRecord<Terms>("shop", "hat-moc").item;
}

/** What delivery costs on a bag of this value. */
export function deliveryFor(subtotal: number, terms: Terms | undefined): number {
  if (!terms || subtotal <= 0) return 0;
  return subtotal >= terms.free_over ? 0 : terms.delivery_fee;
}
