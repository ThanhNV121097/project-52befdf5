import { Link } from "react-router-dom";
import { T, useContent } from "../editable";
import OverviewPage from "../components/admin/OverviewPage";
import { Badge } from "../components/admin";
import { toneOf } from "../components/admin/fields";
import AdminLowStock from "../components/AdminLowStock";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "../components/ui/table";
import { useCollection } from "../data";
import { formatDateTime, formatPrice } from "../lib/format";
import type { Order, Product } from "../lib/shop";
import { useAdminNav } from "./admin-nav";

/**
 * The first screen of the roastery's own side: what the owner signs in to
 * find out — orders waiting to be confirmed, the cash out with couriers, how
 * many beans are on sale, the monthly deliveries — then the latest orders and
 * the beans running low before the next roast.
 */
export default function AdminOverview() {
  const nav = useAdminNav();
  const beans = useCollection<Product>("products", { pageSize: 500 }).items;
  const orders = useCollection<Order>("orders", { sort: "-placed", pageSize: 500 }).items;
  const subs = useCollection("subscriptions", { where: { status: "active" }, pageSize: 1 }).total;
  const waiting = orders.filter((o) => o.status === "new").length;
  const out = orders.filter((o) => o.status === "out").reduce((s, o) => s + o.total, 0);
  const live = beans.filter((p) => p.status === "live");
  const soldOut = live.filter((p) => (p.stock ?? 0) === 0).length;
  const low = live.filter((p) => (p.stock ?? 0) < 15);
  const words: Record<string, string> = {
    new: useContent("pages.admin.orders.new"),
    roasting: useContent("pages.admin.orders.roasting"),
    out: useContent("pages.admin.orders.out"),
    delivered: useContent("pages.admin.orders.delivered"),
    cancelled: useContent("pages.admin.orders.cancelled"),
  };
  const lowLabels = [
    useContent("pages.admin.overview.col_product"),
    useContent("pages.admin.overview.col_kind"),
    useContent("pages.admin.overview.col_stock"),
  ] as const;
  const cols = {
    order: useContent("pages.admin.overview.col_order"),
    placed: useContent("pages.admin.overview.col_placed"),
    district: useContent("pages.admin.overview.col_district"),
    total: useContent("pages.admin.overview.col_total"),
    status: useContent("pages.admin.overview.col_status"),
  };
  return (
    <OverviewPage
      title={useContent("pages.admin.overview.title")}
      nav={nav}
      stats={[
        { label: useContent("pages.admin.overview.new_orders"), value: waiting, icon: "notify", to: "/admin/orders?status=new", note: useContent("pages.admin.overview.new_note") },
        { label: useContent("pages.admin.overview.to_collect"), value: formatPrice(out), icon: "cash", to: "/admin/orders?status=out", note: useContent("pages.admin.overview.collect_note") },
        { label: useContent("pages.admin.overview.on_sale"), value: live.length, icon: "tag", to: "/admin/products", note: `${soldOut} ${useContent("pages.admin.overview.sold_out")}` },
        { label: useContent("pages.admin.overview.subs"), value: subs, icon: "date", to: "/admin/subscriptions", note: useContent("pages.admin.overview.subs_note") },
      ]}
      panels={[
        {
          title: useContent("pages.admin.overview.latest_title"),
          content: (
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead>{cols.order}</TableHead><TableHead>{cols.placed}</TableHead><TableHead>{cols.district}</TableHead>
                  <TableHead className="text-right">{cols.total}</TableHead><TableHead>{cols.status}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {orders.slice(0, 6).map((o) => (
                  <TableRow key={o.id}>
                    <TableCell><Link to={`/admin/orders/${o.id}`} className="font-medium text-ink hover:underline">{o.id.toUpperCase()}</Link></TableCell>
                    <TableCell className="tabular-nums text-ink-soft">{formatDateTime(o.placed)}</TableCell>
                    <TableCell className="text-ink-soft">{o.district}</TableCell>
                    <TableCell className="text-right tabular-nums">{formatPrice(o.total)}</TableCell>
                    <TableCell><Badge tone={toneOf(o.status)}>{words[o.status] ?? o.status}</Badge></TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ),
        },
        {
          title: useContent("pages.admin.overview.low_title"),
          content: low.length > 0 ? <AdminLowStock rows={low} labels={lowLabels} /> : <T k="pages.admin.overview.low_none" as="p" className="text-sm text-ink-soft" />,
        },
      ]}
    />
  );
}
