import { useContent } from "../editable";
import ListPage from "../components/admin/ListPage";
import { columnsOf, useAdminNav } from "./admin-nav";

/** The monthly deliveries: who, which bean, how many bags, and whether it is running. */
export default function AdminSubscriptions() {
  const nav = useAdminNav();
  const title = useContent("pages.admin.subscriptions.title");
  const status = useContent("pages.admin.subscriptions.status");
  const words = {
    active: useContent("pages.admin.subscriptions.active"),
    paused: useContent("pages.admin.subscriptions.paused"),
    cancelled: useContent("pages.admin.subscriptions.cancelled"),
  };
  return (
    <ListPage
      collection="subscriptions"
      title={title}
      nav={nav}
      columns={columnsOf("subscriptions", ["customer", "district", "bean", "size", "grind", "bags", "monthly", "status"])}
      filters={[{ key: "status", label: status, options: Object.entries(words) }]}
    />
  );
}
