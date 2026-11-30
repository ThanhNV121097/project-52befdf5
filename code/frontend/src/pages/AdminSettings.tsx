import { useContent } from "../editable";
import RecordPage from "../components/admin/RecordPage";
import { useAdminNav } from "./admin-nav";

/** The roastery's delivery fee, free-delivery threshold, districts, monthly-delivery rules and figures: one record. */
export default function AdminSettings() {
  const nav = useAdminNav();
  const title = useContent("pages.admin.settings.title");
  return <RecordPage collection="shop" id="hat-moc" nav={nav} title={title} />;
}
