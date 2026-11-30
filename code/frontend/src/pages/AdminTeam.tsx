import { useContent } from "../editable";
import ListPage from "../components/admin/ListPage";
import { useAdminNav } from "./admin-nav";

/** The people on the story page. */
export default function AdminTeam() {
  const nav = useAdminNav();
  return <ListPage collection="team" title={useContent("pages.admin.team.title")} nav={nav} search={false} />;
}
