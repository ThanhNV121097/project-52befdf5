import { useContent } from "../editable";
import ListPage from "../components/admin/ListPage";
import { useAdminNav } from "./admin-nav";

/** The questions on the contact page. */
export default function AdminFaqs() {
  const nav = useAdminNav();
  return <ListPage collection="faqs" title={useContent("pages.admin.faqs.title")} nav={nav} />;
}
