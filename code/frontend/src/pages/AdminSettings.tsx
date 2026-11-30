import { useContent } from "../editable";
import SettingsPage from "../components/admin/SettingsPage";
import { fieldsOf } from "../components/admin/fields";
import { saveRow } from "../components/admin/store";
import { useRecord, type Row } from "../data";
import { useAdminNav } from "./admin-nav";

/**
 * The roastery's terms as one form, not a record: the delivery fee and the
 * free-delivery threshold, the districts it reaches, what happens on a
 * cancellation or a sell-out, the monthly delivery's rules, and the figures
 * the story page shows. Grouped by the tabs src/data/schema.json gives them.
 */
export default function AdminSettings() {
  const nav = useAdminNav();
  const { item } = useRecord("shop", "hat-moc");
  const specs = fieldsOf("shop");
  const sections = [...new Set(specs.map((f) => f.section ?? ""))];
  return (
    <SettingsPage
      title={useContent("pages.admin.settings.title")}
      nav={nav}
      groups={sections.map((s) => ({ title: s || undefined, fields: specs.filter((f) => (f.section ?? "") === s) }))}
      values={(item ?? {}) as Record<string, unknown>}
      onSave={(values) => { saveRow("shop", { ...(item ?? {}), ...values, id: "hat-moc" } as Row); }}
    />
  );
}
