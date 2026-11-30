import { useContent } from "../editable";
import ListPage from "../components/admin/ListPage";
import type { Column } from "../components/DataTable";
import type { Row } from "../data";
import { columnsOf, useAdminNav } from "./admin-nav";

/**
 * Every order, newest first, filtered by where it is — "waiting to be
 * confirmed" is a link the owner keeps. Orders come from the checkout, so
 * there is no Add; a row opens the order with the customer's details.
 */
export default function AdminOrders() {
  const nav = useAdminNav();
  const s = (k: string) => useContent(`pages.admin.orders.${k}`);
  const number: Column<Row> = { key: "id", label: useContent("pages.admin.overview.col_order"), sortable: true, render: (r) => String(r.id).toUpperCase() };
  return (
    <ListPage
      collection="orders"
      title={s("title")}
      nav={nav}
      add={false}
      rowHref={(r) => `/admin/orders/${r.id}`}
      searchPlaceholder={s("search")}
      columns={[number, ...columnsOf("orders", ["placed", "customer", "district", "total", "status"])]}
      filters={[{ key: "status", label: s("status"), options: [["new", s("new")], ["roasting", s("roasting")], ["out", s("out")], ["delivered", s("delivered")], ["cancelled", s("cancelled")]] }]}
    />
  );
}
