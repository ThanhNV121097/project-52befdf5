import { Link, useParams } from "react-router-dom";
import { T, useContent, useList } from "../editable";
import { usePageMeta } from "../seo";
import { useRecord } from "../data";
import { formatDateTime, formatPrice } from "../lib/format";
import { useTerms, type Order as Placed } from "../lib/shop";
import { digits } from "../components/ContactDock";
import Icon, { type IconName } from "../components/Icon";

const STEP_ICONS: IconName[] = ["check", "package", "shipping", "home"];
import PhotoBand from "../components/PhotoBand";
import ProductImage from "../components/ProductImage";
import { brown, cream } from "../components/ProductCard";

/**
 * AFTER THE ORDER. The answer first and largest — a check and "Order HM-1048
 * is in" — then the four steps as one line with where it is now, what was
 * ordered with its pictures and the cash to have ready, who to ask, and at
 * the foot the one way on: a bag every month.
 *
 * It shows nothing the order's private fields hold (name, phone, address):
 * those are the owner's to read, in the management area.
 */
export default function Order() {
  usePageMeta("pages.order.title", "pages.order.description");
  const { id } = useParams();
  const { item } = useRecord<Placed>("orders", id);
  const terms = useTerms();
  const steps = useList<{ label: string; status: string }>("pages.order.steps");
  const phone = useContent("contact.phone");
  const zalo = useContent("contact.zalo");
  if (!item) {
    return (
      <div className="flex flex-col items-center gap-6 py-24 text-center">
        <T k="pages.order.missing" as="h1" className="text-[length:var(--size-h1)] leading-tight text-ink" />
        <Link to="/shop" className={brown}><T k="pages.order.shop" /></Link>
      </div>
    );
  }
  const cancelled = item.status === "cancelled";
  const at = Math.max(0, steps.findIndex((s) => s.status === item.status));
  const number = item.id.toUpperCase();
  return (
    <div className="pt-12">
      <header data-testid="order-placed" data-record={`orders:${item.id}`} className="mx-auto max-w-[40rem] text-center">
        <span className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-accent text-accent-ink"><Icon name={cancelled ? "info" : "done"} size={30} /></span>
        <h1 className="mt-6 text-[length:var(--size-h1)] leading-[1.1] text-ink">
          <T k="pages.order.heading" /> <span className="tabular-nums">{number}</span> {!cancelled && <T k="pages.order.heading_after" />}
        </h1>
        <T k={cancelled ? "pages.order.cancelled" : "pages.order.line"} as="p" className="mx-auto mt-5 max-w-[30rem] text-sm leading-relaxed text-ink-soft" />
      </header>

      {!cancelled && (
        <ol className="mx-auto mt-12 grid max-w-5xl grid-cols-4 gap-2 lg:gap-3" aria-label={steps.map((s) => s.label).join(", ")}>
          {steps.map((s, i) => (
            <li key={s.status} aria-current={i === at ? "step" : undefined}
              className={`flex flex-col items-center gap-2 rounded border p-3 text-center lg:flex-row lg:gap-3 lg:p-5 lg:text-left ${i <= at ? "border-accent bg-surface" : "border-line"}`}>
              <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-full ${i <= at ? "bg-accent text-accent-ink" : "bg-surface text-ink-soft"}`}><Icon name={STEP_ICONS[i] ?? "check"} size={18} /></span>
              <span className={`text-xs sm:text-sm ${i <= at ? "font-medium text-ink" : "text-ink-soft"}`}>{s.label}</span>
            </li>
          ))}
        </ol>
      )}

      <section className="mx-auto mt-16 flex max-w-5xl flex-col gap-10 lg:flex-row lg:items-start lg:gap-14">
        <div className="min-w-0 flex-1">
          <T k="pages.order.ordered" as="h2" className="mb-4 font-display text-2xl font-semibold text-ink" />
          <ul className="divide-y divide-line border-y border-line">
            {(item.items ?? []).map((l) => (
              <li key={`${l.id}-${l.variant}`} className="flex items-center gap-5 py-4">
                <Link to={`/shop/${l.id}`} className="w-20 shrink-0"><ProductImage src={l.image} alt={l.name} aspect="1/1" /></Link>
                <div className="min-w-0 flex-1">
                  <Link to={`/shop/${l.id}`} className="font-medium text-ink hover:underline">{l.name}</Link>
                  {l.variant && <p className="text-sm text-ink-soft">{l.variant}</p>}
                </div>
                <span className="text-sm tabular-nums text-ink-soft">{l.qty} × {formatPrice(l.price)}</span>
                <span className="w-28 text-right font-medium tabular-nums text-ink">{formatPrice(l.qty * l.price)}</span>
              </li>
            ))}
          </ul>
        </div>
        <aside className="flex flex-col gap-3 rounded bg-surface p-6 text-sm lg:w-96 lg:p-8">
          <p className="flex justify-between"><T k="pages.order.placed" className="text-ink-soft" /><span className="tabular-nums text-ink">{formatDateTime(item.placed)}</span></p>
          <p className="flex justify-between"><T k="pages.order.district" className="text-ink-soft" /><span className="text-ink">{item.district}</span></p>
          {terms && <p className="flex justify-between"><T k="pages.order.arrives" className="text-ink-soft" /><span className="text-ink">{terms.delivery_days}</span></p>}
          <p className="flex justify-between"><T k="pages.order.payment" className="text-ink-soft" /><span className="flex items-center gap-1.5 text-ink"><Icon name="cash" size={16} /><T k="pages.order.cod" /></span></p>
          <p className="flex justify-between border-t border-line pt-3"><T k="pages.order.subtotal" className="text-ink-soft" /><span className="tabular-nums text-ink">{formatPrice(item.subtotal)}</span></p>
          <p className="flex justify-between"><T k="pages.order.delivery" className="text-ink-soft" /><span className="tabular-nums text-ink">{item.delivery_fee === 0 ? <T k="pages.order.free" /> : formatPrice(item.delivery_fee)}</span></p>
          <p className="flex items-baseline justify-between border-t border-line pt-3"><T k="pages.order.total" className="text-ink" /><span className="font-display text-3xl font-semibold tabular-nums text-ink">{formatPrice(item.total)}</span></p>
          <div className="mt-4 border-t border-line pt-4">
            <T k="pages.order.ask_title" as="p" className="font-medium text-ink" />
            <T k="pages.order.ask_line" as="p" className="mt-1 text-ink-soft" />
            <div className="mt-4 flex gap-3">
              {phone && <a href={`tel:${digits(phone)}`} className={`flex-1 gap-2 bg-ground ${cream}`}><Icon name="phone" size={16} /><T k="pages.order.call" /></a>}
              {zalo && <a href={`https://zalo.me/${digits(zalo)}`} target="_blank" rel="noreferrer" className={`flex-1 gap-2 ${brown}`}><Icon name="chat" size={16} /><T k="pages.order.zalo" /></a>}
            </div>
          </div>
        </aside>
      </section>

      <div className="pt-24">
        <PhotoBand image="/images/subscribe-band.jpg">
          <T k="pages.order.promise_title" as="h2" className="max-w-[18ch] font-display text-[length:var(--size-h2)] font-semibold leading-[1.1]" />
          <Link to="/subscribe" className={cream}><T k="pages.order.promise_cta" /></Link>
        </PhotoBand>
      </div>
    </div>
  );
}
