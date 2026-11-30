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
  const perLine = useContent("pages.admin.settings.districts_hint");
  // The districts are edited as one district a line: seventeen tags in a row
  // read as a wall of chips, and a list of places is typed, not picked.
  const specs = fieldsOf("shop").map((f) => (f.key === "districts" ? { ...f, type: "longtext", hint: perLine } : f));
  const sections = [...new Set(specs.map((f) => f.section ?? ""))];
  const record = (item ?? {}) as Record<string, unknown>;
  const values = { ...record, districts: Array.isArray(record.districts) ? (record.districts as string[]).join("\n") : "" };
  return (
    <SettingsPage
      title={useContent("pages.admin.settings.title")}
      nav={nav}
      groups={sections.map((s) => ({ title: s || undefined, fields: specs.filter((f) => (f.section ?? "") === s) }))}
      values={values}
      onSave={(next) => {
        const districts = String(next.districts ?? "").split("\n").map((d) => d.trim()).filter(Boolean);
        saveRow("shop", { ...record, ...next, districts, id: "hat-moc" } as Row);
      }}
    />
  );
}
