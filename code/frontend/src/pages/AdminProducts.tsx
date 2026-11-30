import { useContent } from "../editable";
import ListPage from "../components/admin/ListPage";
import { columnsOf, useAdminNav } from "./admin-nav";

/**
 * Every bean, as a list to search, filter, add to and edit — its prices for
 * both bag sizes, its roast date and the bags left in the columns the owner
 * updates every roast day. The form comes from src/data/schema.json.
 */
export default function AdminProducts() {
  const nav = useAdminNav();
  return (
    <ListPage
      collection="products"
      title={useContent("pages.admin.products.title")}
      nav={nav}
      rowHref={(r) => `/admin/products/${r.id}`}
      searchPlaceholder={useContent("pages.admin.products.search")}
      columns={columnsOf("products", ["image", "name", "category", "roast", "price", "price_500", "roast_date", "stock", "status"])}
      filters={[
        { key: "status", label: useContent("pages.admin.products.status"), options: [["live", useContent("pages.admin.products.live")], ["draft", useContent("pages.admin.products.draft")]] },
        { key: "roast", label: useContent("pages.admin.products.roast"), options: [["light", useContent("pages.admin.products.light")], ["medium", useContent("pages.admin.products.medium")], ["dark", useContent("pages.admin.products.dark")]] },
      ]}
    />
  );
}
