import { useContent } from "../editable";
import { useCollection } from "../data";
import type { NavGroup } from "../components/DashboardLayout";
import { columnsFromFields, fieldsOf } from "../components/admin/fields";
import type { Column } from "../components/DataTable";
import type { Row } from "../data";

/**
 * The management area's menu, once, for every page of it: the orders first,
 * because they are what the owner opens it for; then the beans and their
 * origins; then the site's own words and terms. Orders waiting to be
 * confirmed carry their count.
 */
export function useAdminNav(): NavGroup[] {
  const waiting = useCollection("orders", { where: { status: "new" }, pageSize: 1 }).total;
  return [
    { items: [{ to: "/admin", label: useContent("pages.admin.nav.overview") }] },
    {
      heading: useContent("pages.admin.nav.sales"),
      items: [
        { to: "/admin/orders", label: useContent("pages.admin.nav.orders"), badge: waiting || undefined },
        { to: "/admin/subscriptions", label: useContent("pages.admin.nav.subscriptions") },
      ],
    },
    {
      heading: useContent("pages.admin.nav.catalogue"),
      items: [
        { to: "/admin/products", label: useContent("pages.admin.nav.products") },
        { to: "/admin/kinds", label: useContent("pages.admin.nav.kinds") },
      ],
    },
    {
      heading: useContent("pages.admin.nav.content"),
      items: [
        { to: "/admin/reviews", label: useContent("pages.admin.nav.reviews") },
        { to: "/admin/team", label: useContent("pages.admin.nav.team") },
        { to: "/admin/faqs", label: useContent("pages.admin.nav.faqs") },
        { to: "/admin/settings", label: useContent("pages.admin.nav.settings") },
      ],
    },
  ];
}

/** A list's columns, read from src/data/schema.json, in the order given. */
export function columnsOf(collection: string, keys: readonly string[]): Column<Row>[] {
  const specs = fieldsOf(collection)
    .filter((f) => keys.includes(f.key))
    .sort((a, b) => keys.indexOf(a.key) - keys.indexOf(b.key));
  return columnsFromFields(specs, keys.length);
}
