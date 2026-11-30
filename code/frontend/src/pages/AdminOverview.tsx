import { Link } from "react-router-dom";
import { T, useContent } from "../editable";
import OverviewPage from "../components/admin/OverviewPage";
import DataTable, { type Column } from "../components/DataTable";
import TableFilters, { FilterSelect, SearchBox } from "../components/TableFilters";
import { useCollection, type Row } from "../data";
import { formatPrice } from "../lib/format";
import { useTableQuery } from "../lib/table";
import type { Product } from "../lib/shop";
import { columnsOf, useAdminNav } from "./admin-nav";

/**
 * The first screen of the roastery's own side: what the owner signs in to
 * find out — new orders, the cash out with couriers, the beans on sale and
 * the monthly deliveries — then the orders themselves, newest first and
 * narrowed by where they are, and a line on what is running low before the
 * next roast.
 */
export default function AdminOverview() {
  const nav = useAdminNav();
  const t = useTableQuery({ size: 5, sort: "-placed" });
  const beans = useCollection<Product>("products", { pageSize: 500 }).items;
  const all = useCollection<{ id: string; status: string; total: number }>("orders", { pageSize: 500 }).items;
  const list = useCollection("orders", { where: { status: t.get("status") }, q: t.q, sort: t.sort || "-placed", page: t.page, pageSize: t.size });
  const subs = useCollection("subscriptions", { where: { status: "active" }, pageSize: 1 }).total;
  const waiting = all.filter((o) => o.status === "new").length;
  const out = all.filter((o) => o.status === "out").reduce((s, o) => s + o.total, 0);
  const live = beans.filter((p) => p.status === "live");
  const soldOut = live.filter((p) => (p.stock ?? 0) === 0).length;
  const low = live.filter((p) => (p.stock ?? 0) < 15).sort((a, b) => (a.stock ?? 0) - (b.stock ?? 0));
  const words = {
    new: useContent("pages.admin.orders.new"),
    roasting: useContent("pages.admin.orders.roasting"),
    out: useContent("pages.admin.orders.out"),
    delivered: useContent("pages.admin.orders.delivered"),
    cancelled: useContent("pages.admin.orders.cancelled"),
  };
  const number: Column<Row> = { key: "id", label: useContent("pages.admin.overview.col_order"), sortable: true, render: (r) => String(r.id).toUpperCase() };
  const bagsLeft = useContent("pages.admin.overview.col_stock");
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
            <div className="flex flex-col gap-4">
              <TableFilters onClear={t.filtering ? t.clear : undefined}>
                <SearchBox value={t.q} onChange={t.setQ} placeholder={useContent("pages.admin.orders.search")} />
                <FilterSelect label={useContent("pages.admin.orders.status")} value={t.get("status")} onChange={(v) => t.set("status", v)} options={Object.entries(words)} />
              </TableFilters>
              <DataTable<Row>
                columns={[number, ...columnsOf("orders", ["placed", "district", "total", "status"])]}
                rows={list.items} rowKey={(r) => r.id} total={list.total} page={list.page} pages={list.pages} size={t.size}
                sort={t.sort} onSort={t.toggleSort} onPage={t.setPage} onSize={t.setSize} sizes={[5, 20, 50]} loading={list.loading}
                href={(r) => `/admin/orders/${r.id}`} caption={useContent("pages.admin.overview.latest_title")} export={false} />
            </div>
          ),
        },
        {
          title: useContent("pages.admin.overview.low_title"),
          content: low.length === 0 ? <T k="pages.admin.overview.low_none" as="p" className="text-sm text-ink-soft" /> : (
            <p className="text-sm leading-relaxed text-ink">
              {low.map((p, i) => (
                <span key={p.id}>{i > 0 && " · "}<Link to={`/admin/products/${p.id}`} className="font-medium hover:underline">{p.name}</Link> <span className="tabular-nums text-ink-soft">({p.stock ?? 0} {bagsLeft.toLowerCase()})</span></span>
              ))}
            </p>
          ),
        },
      ]}
    />
  );
}
