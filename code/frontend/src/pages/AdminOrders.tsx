import { useContent } from "../editable";
import ListPage from "../components/admin/ListPage";
import type { Column } from "../components/DataTable";
import type { Row } from "../data";
import { columnsOf, useAdminNav } from "./admin-nav";

/**
 * Every order, filtered by where it is — "waiting to be confirmed" is a link
 * the owner keeps. Orders come from the checkout, so there is no Add; a row
 * opens the order with the customer's details.
 */
export default function AdminOrders() {
  const nav = useAdminNav();
  const title = useContent("pages.admin.orders.title");
  const search = useContent("pages.admin.orders.search");
  const status = useContent("pages.admin.orders.status");
  const words = {
    new: useContent("pages.admin.orders.new"),
    roasting: useContent("pages.admin.orders.roasting"),
    out: useContent("pages.admin.orders.out"),
    delivered: useContent("pages.admin.orders.delivered"),
    cancelled: useContent("pages.admin.orders.cancelled"),
  };
  const number: Column<Row> = { key: "id", label: useContent("pages.admin.overview.col_order"), sortable: true, render: (r) => String(r.id).toUpperCase() };
  return (
    <ListPage
      collection="orders"
      title={title}
      nav={nav}
      add={false}
      rowHref={(r) => `/admin/orders/${r.id}`}
      searchPlaceholder={search}
      columns={[number, ...columnsOf("orders", ["placed", "customer", "district", "total", "status"])]}
      filters={[{ key: "status", label: status, options: Object.entries(words) }]}
    />
  );
}
