import { collections, type Row } from "../../data";
import { saveRow } from "../../components/admin/store";
import type { CartLine } from "../cart";
import { deliveryFor, type Terms } from "../shop";

/**
 * THE DESIGN'S ORDERS AND MONTHLY DELIVERIES, against mock data.
 *
 * An order placed at checkout is written into the same in-memory store the
 * management area's Orders list reads (src/data/orders.json), so the owner
 * sees it arrive there; a monthly delivery likewise lands in Monthly
 * deliveries. A reload brings the JSON back. The backend story replaces this
 * module behind the same two names: the order is then saved by the server,
 * which alone decides its number and its total.
 */

export interface Customer {
  name: string;
  phone: string;
  address: string;
  district: string;
  note?: string;
}

/** The next order number after the highest one there is: hm-1049. */
function nextOrderId(): string {
  const ids = (collections().orders ?? []).map((r) => Number(String(r.id).replace(/\D/g, "")) || 0);
  return `hm-${Math.max(1000, ...ids) + 1}`;
}

export function placeOrder(lines: readonly CartLine[], who: Customer, terms: Terms | undefined): string {
  const subtotal = lines.reduce((s, l) => s + l.price * l.qty, 0);
  const delivery = deliveryFor(subtotal, terms);
  const id = nextOrderId();
  saveRow("orders", {
    id,
    placed: new Date().toISOString().slice(0, 16),
    status: "new",
    customer: who.name,
    phone: who.phone,
    district: who.district,
    address: who.address,
    note: who.note ?? "",
    summary: lines.map((l) => `${l.qty} × ${l.name}${l.variant ? ` (${l.variant})` : ""}`).join("\n"),
    items: lines.map((l) => ({ id: l.id, name: l.name, variant: l.variant ?? "", qty: l.qty, price: l.price, image: l.image ?? "" })),
    subtotal,
    delivery_fee: delivery,
    total: subtotal + delivery,
    payment: "cod",
    _source: "assumed",
  } as Row);
  return id;
}

export interface MonthlyChoice {
  bean: string;
  size: string;
  grind: string;
  bags: number;
  monthly: number;
}

export function startSubscription(choice: MonthlyChoice, who: Customer): string {
  const saved = saveRow("subscriptions", {
    id: "",
    customer: who.name,
    phone: who.phone,
    district: who.district,
    address: who.address,
    ...choice,
    started: new Date().toISOString().slice(0, 10),
    status: "active",
    _source: "assumed",
  } as Row);
  return saved.id;
}

/** What the bag and the checkout show while the design is being looked at
 *  with nothing put in the bag (src/lib/demo.ts). */
export const EXAMPLE_LINES: CartLine[] = [
  { id: "cau-dat-bourbon", name: "Cầu Đất Bourbon", price: 330000, image: "/images/products-cau-dat-bourbon.jpg", variant: "500 g · Pour-over", qty: 1 },
  { id: "dak-lak-phin-blend", name: "Phin Quận 3 Blend", price: 110000, image: "/images/products-dak-lak-phin-blend.jpg", variant: "250 g · Phin", qty: 2 },
  { id: "ethiopia-yirgacheffe", name: "Ethiopia Yirgacheffe", price: 250000, image: "/images/products-ethiopia-yirgacheffe.jpg", variant: "250 g · Whole bean", qty: 1 },
];
