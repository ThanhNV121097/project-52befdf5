import { useParams } from "react-router-dom";
import { useContent } from "../editable";
import RecordPage from "../components/admin/RecordPage";
import { Panel } from "../components/admin";
import ProductImage from "../components/ProductImage";
import { useRecord } from "../data";
import { formatDateTime, formatPrice } from "../lib/format";
import type { Order } from "../lib/shop";
import { useAdminNav } from "./admin-nav";

/**
 * One order, open: what was ordered with its pictures and the cash to
 * collect, above the order's own fields — its status to move on, who and
 * where.
 */
export default function AdminOrder() {
  const { id } = useParams();
  const nav = useAdminNav();
  const { item } = useRecord<Order>("orders", id);
  const title = useContent("pages.admin.orders.title");
  const ordered = useContent("pages.order.ordered");
  const total = useContent("pages.order.total");
  return (
    <RecordPage collection="orders" id={id} nav={nav} backTo="/admin/orders" title={title}>
      {item && (
        <Panel title={`${item.id.toUpperCase()} · ${formatDateTime(item.placed)} · ${item.district}`}>
          <p className="mb-3 text-sm text-ink-soft">{ordered}</p>
          <ul className="divide-y divide-line">
            {(item.items ?? []).map((l) => (
              <li key={`${l.id}-${l.variant}`} className="flex items-center gap-4 py-3 text-sm">
                <span className="w-12 shrink-0"><ProductImage src={l.image} alt={l.name} aspect="1/1" /></span>
                <span className="min-w-0 flex-1"><span className="font-medium text-ink">{l.name}</span> <span className="text-ink-soft">· {l.variant}</span></span>
                <span className="tabular-nums text-ink-soft">{l.qty} × {formatPrice(l.price)}</span>
                <span className="w-28 text-right tabular-nums text-ink">{formatPrice(l.qty * l.price)}</span>
              </li>
            ))}
          </ul>
          <p className="mt-3 flex justify-between border-t border-line pt-3 text-sm"><span className="text-ink-soft">{total}</span><span className="font-semibold tabular-nums text-ink">{formatPrice(item.total)}</span></p>
        </Panel>
      )}
    </RecordPage>
  );
}
