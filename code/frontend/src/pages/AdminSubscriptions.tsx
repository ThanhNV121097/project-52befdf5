import { useContent } from "../editable";
import ListPage from "../components/admin/ListPage";
import { columnsOf, useAdminNav } from "./admin-nav";

/** The monthly deliveries: who, which bean, how many bags, and whether it is running. */
export default function AdminSubscriptions() {
  const nav = useAdminNav();
  const s = (k: string) => useContent(`pages.admin.subscriptions.${k}`);
  return (
    <ListPage
      collection="subscriptions"
      title={s("title")}
      nav={nav}
      columns={columnsOf("subscriptions", ["customer", "district", "bean", "size", "grind", "bags", "monthly", "status"])}
      filters={[{ key: "status", label: s("status"), options: [["active", s("active")], ["paused", s("paused")], ["cancelled", s("cancelled")]] }]}
    />
  );
}
