import { useEffect, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { T, useContent, useList } from "../editable";
import { usePageMeta } from "../seo";
import { useCollection, type Filter } from "../data";
import { useTableQuery } from "../lib/table";
import { formatPrice } from "../lib/format";
import { ROASTS, type Department, type Product } from "../lib/shop";
import Chips from "../components/Chips";
import FilterRail from "../components/FilterRail";
import Grid from "../components/Grid";
import Icon from "../components/Icon";
import ProductCard, { brown, cream } from "../components/ProductCard";
import Select from "../components/Select";

/** The price bands a 250 g bag is narrowed by. */
const BANDS: Record<string, { from?: number; to?: number }> = {
  low: { to: 149999 },
  mid: { from: 150000, to: 249999 },
  high: { from: 250000 },
};

const ROAST_DOT: Record<string, string> = { light: "bg-[var(--roast-light)]", medium: "bg-[var(--roast-medium)]", dark: "bg-[var(--roast-dark)]" };

/**
 * THE BEANS. A centred head says what this is and how many there are; under
 * it the roast as three chips (what a coffee buyer narrows by first), the
 * search box and the order. At the left the origins, the process and the
 * price; at the right the beans, three to a row, the same card as the home
 * page. Every choice lives in the address bar, so "light roasts from
 * Ethiopia" is a link somebody can send.
 */
export default function Shop() {
  usePageMeta("pages.shop.title", "pages.shop.description");
  const t = useTableQuery({ size: 9, sort: "-roast_date" });
  const origins = useCollection<Department>("categories", { pageSize: 24 }).items;
  const roast = t.get("roast");
  const band = BANDS[t.get("price")];
  const where: Record<string, Filter | undefined> = {
    status: "live",
    category: t.list("category"),
    process: t.list("process"),
    roast: roast || undefined,
    price: band,
  };
  const { items, total, hasMore, loadMore, loading } = useCollection<Product>("products", {
    where, q: t.q, search: ["name", "fact", "description", "notes", "variety", "producer"], sort: t.sort || "-roast_date", pageSize: 9,
  });
  const roastWords = { light: useContent("pages.shop.roasts.light"), medium: useContent("pages.shop.roasts.medium"), dark: useContent("pages.shop.roasts.dark") };
  const processWords = [
    ["washed", useContent("pages.shop.processes.washed")],
    ["natural", useContent("pages.shop.processes.natural")],
    ["honey", useContent("pages.shop.processes.honey")],
  ] as const;
  const under = useContent("pages.shop.price_under");
  const from = useContent("pages.shop.price_over");
  const between = useContent("pages.shop.price_between");
  const sortOptions = useList<{ value: string; label: string }>("pages.shop.sort_options");
  const sortLabel = useContent("pages.shop.sort");
  const searchLabel = useContent("pages.shop.search");
  const [q, setQ] = useState(t.q);
  const [filters, setFilters] = useState(false);
  const homeLabel = useContent("pages.shop.home");
  useEffect(() => { setQ(t.q); }, [t.q]);
  const search = (e: FormEvent) => { e.preventDefault(); t.setQ(q.trim()); };
  const one = t.list("category").length === 1 ? origins.find((d) => d.id === t.list("category")[0]) : undefined;

  return (
    <div className="pt-10">
      <nav aria-label="Breadcrumb" className="mb-8 flex items-center gap-1.5 text-sm text-ink-soft">
        <Link to="/" className="grid h-6 place-items-center hover:text-ink"><Icon name="home" size={16} label={homeLabel} /></Link>
        <Icon name="next" size={16} />
        <Link to="/shop" className="whitespace-nowrap hover:text-ink"><T k="pages.shop.crumb" /></Link>
        {one && (<><Icon name="next" size={16} /><span className="text-ink">{one.name}</span></>)}
      </nav>

      <header className="mx-auto mb-10 max-w-[40rem] text-center">
        <h1 className="text-[length:var(--size-h1)] leading-[1.1] text-ink">{one ? one.name : <T k="pages.shop.heading" />}</h1>
        {one?.line ? <p className="mx-auto mt-5 max-w-[30rem] text-sm leading-relaxed text-ink-soft">{one.line}</p>
          : <T k="pages.shop.line" as="p" className="mx-auto mt-5 max-w-[30rem] text-sm leading-relaxed text-ink-soft" />}
        <p data-testid="shop-count" className="mt-4 text-sm text-ink-soft">
          <span className="font-display text-2xl font-semibold tabular-nums text-ink">{total}</span>{" "}<T k="pages.shop.count" />
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2" role="group" aria-label={useContent("pages.shop.filter_roast")}>
          {ROASTS.map((r) => {
            const on = roast === r;
            return (
              <button key={r} type="button" aria-pressed={on} data-testid={`roast-${r}`} onClick={() => t.set("roast", on ? "" : r)}
                className={`inline-flex min-h-11 items-center gap-2 rounded-full border px-5 text-sm transition-colors ${on ? "border-accent bg-accent text-accent-ink" : "border-line text-ink hover:border-accent"}`}>
                <span className={`h-2.5 w-2.5 rounded-full ${ROAST_DOT[r]}`} aria-hidden="true" />{roastWords[r]}
              </button>
            );
          })}
        </div>
      </header>

      <div className="mb-8 flex flex-col gap-3 border-y border-line py-4 md:flex-row md:items-center md:justify-between">
        <form role="search" onSubmit={search} className="flex min-w-0 flex-1 items-center gap-3 md:max-w-md">
          <Icon name="search" size={18} className="text-ink-soft" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={searchLabel} aria-label={searchLabel} data-testid="shop-search"
            className="min-w-0 flex-1 appearance-none rounded-[var(--radius-sm)] border border-field bg-ground px-3 py-2 text-sm text-ink placeholder:text-ink-soft" />
          <button type="submit" className={`${cream} px-4 py-2`}><T k="pages.shop.search_go" /></button>
        </form>
        <div className="flex items-center gap-3 text-sm">
          <Icon name="sort" size={18} className="text-ink-soft" />
          <span className="text-ink-soft">{sortLabel}</span>
          <Select aria-label={sortLabel} className="w-52" value={t.sort || "-roast_date"} options={sortOptions} onChange={(v) => t.set("sort", v)} />
        </div>
      </div>

      {t.q && (
        <p className="mb-6 text-sm text-ink-soft"><T k="pages.shop.searching" />{" "}<span className="font-medium text-ink">“{t.q}”</span></p>
      )}

      <button type="button" aria-expanded={filters} onClick={() => setFilters((f) => !f)} data-testid="shop-filters"
        className={`mb-6 inline-flex items-center gap-2 lg:hidden ${cream}`}>
        <Icon name="filter" size={18} /><T k="pages.shop.filters" />
      </button>
      <div className="flex flex-col gap-8 lg:flex-row lg:gap-12">
        <div className={`${filters ? "flex" : "hidden"} flex-col gap-6 lg:flex lg:w-56 lg:shrink-0`}>
          <FilterRail
            clear={<T k="pages.shop.clear" />}
            groups={[
              { key: "category", label: <T k="pages.shop.filter_origin" />, options: origins.map((d) => [d.id, d.name] as const) },
              { key: "process", label: <T k="pages.shop.filter_process" />, options: processWords },
            ]}
          />
          <Chips label={<T k="pages.shop.filter_price" />} testid="price" allowNone value={t.get("price")} onChange={(v) => t.set("price", v)}
            className="[&_div]:flex-col [&_button]:w-full"
            options={[
              { value: "low", label: `${under} ${formatPrice(150000)}` },
              { value: "mid", label: `${formatPrice(150000)} ${between} ${formatPrice(250000)}` },
              { value: "high", label: `${from} ${formatPrice(250000)}` },
            ]} />
        </div>
        <div className="min-w-0 flex-1">
          {items.length === 0 && !loading ? (
            <div className="rounded bg-surface px-6 py-16 text-center">
              <T k="pages.shop.empty_title" as="h2" className="font-display text-2xl font-semibold text-ink" />
              <T k="pages.shop.empty" as="p" className="mx-auto mt-3 max-w-[40ch] text-sm text-ink-soft" />
              <button type="button" onClick={t.clear} data-testid="shop-clear" className={`mt-6 ${brown}`}>
                <T k="pages.shop.clear" />
              </button>
            </div>
          ) : (
            <Grid count={items.length} max={3} phone={1}>
              {items.map((p) => <ProductCard key={p.id} product={p} />)}
            </Grid>
          )}
          {hasMore && (
            <p className="mt-12 text-center">
              <button type="button" onClick={loadMore} className={`border border-[var(--accent)] ${cream}`}><T k="pages.shop.more" /></button>
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
