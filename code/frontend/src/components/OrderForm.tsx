import { useState, type FormEvent, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { T, useContent } from "../editable";
import { clearCart, type CartLine } from "../lib/cart";
import { formatPrice } from "../lib/format";
import { placeOrder } from "../lib/mock/orders";
import { useTerms } from "../lib/shop";
import { sendEnquiry } from "../site";
import Icon from "./Icon";
import Select from "./Select";
import { brown, cream } from "./ProductCard";

/**
 * THE ORDER, PLACED. Three short groups — who it is for, where it goes, how
 * it is paid — and the pair at the foot: back to the bag, or place it.
 *
 * Cash on delivery is the one way to pay, so it is shown as a marked option
 * rather than asked about. The district is chosen from the districts the
 * roastery delivers to (src/data/shop.json), so an address it cannot reach is
 * never accepted. The order is saved where the management area's Orders list
 * reads it (src/lib/mock/orders.ts), the owner is told through the site's
 * inbox, and the visitor lands on the order's own page.
 */
export default function OrderForm({ lines, className = "" }: { lines: readonly CartLine[]; className?: string }) {
  const navigate = useNavigate();
  const terms = useTerms();
  const [district, setDistrict] = useState("");
  const [problem, setProblem] = useState("");
  const [sending, setSending] = useState(false);
  const pick = useContent("pages.checkout.district_pick");
  const needDistrict = useContent("pages.checkout.need_district");

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!district) { setProblem(needDistrict); return; }
    const data = new FormData(e.currentTarget);
    const value = (k: string) => String(data.get(k) ?? "").trim();
    if (value("website")) return;
    setSending(true);
    const who = { name: value("name"), phone: value("phone"), address: value("address"), district, note: value("note") };
    const id = placeOrder(lines, who, terms);
    const order = lines.map((l) => `${l.qty} × ${l.name}${l.variant ? ` (${l.variant})` : ""} — ${formatPrice(l.price * l.qty)}`).join("\n");
    // The owner's inbox is told as well; the order is already saved, so a
    // site whose inbox is not connected yet still shows the visitor theirs.
    await sendEnquiry({
      name: who.name, reply_to: who.phone,
      message: [`Order ${id.toUpperCase()}`, order, who.note].filter(Boolean).join("\n\n"),
      details: { address: `${who.address}, ${district}`, payment: "COD" },
    }).catch(() => undefined);
    clearCart();
    navigate(`/order/${id}`);
  }

  const input = "w-full appearance-none rounded-[var(--radius-sm)] border border-field bg-ground px-4 py-3 text-ink";
  return (
    <form onSubmit={(e) => void submit(e)} className={`flex flex-col gap-10 ${className}`}>
      <Group n={1} k="pages.checkout.who">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field id="co-name" k="pages.checkout.name"><input id="co-name" name="name" autoComplete="name" required className={input} /></Field>
          <Field id="co-phone" k="pages.checkout.phone"><input id="co-phone" name="phone" type="tel" autoComplete="tel" required className={input} /></Field>
        </div>
      </Group>
      <Group n={2} k="pages.checkout.where">
        <div className="grid gap-4 sm:grid-cols-[2fr_1fr]">
          <Field id="co-address" k="pages.checkout.address"><input id="co-address" name="address" autoComplete="street-address" required className={input} /></Field>
          <Field id="co-district" k="pages.checkout.district">
            <Select id="co-district" value={district} onChange={(v) => { setDistrict(v); setProblem(""); }} placeholder={pick}
              options={(terms?.districts ?? []).map((d) => ({ value: d, label: d }))} className="[&>button]:min-h-[50px] [&>button]:bg-ground [&>button]:text-base" />
          </Field>
        </div>
        <Field id="co-note" k="pages.checkout.note">
          <textarea id="co-note" name="note" rows={2} className={input} />
          <T k="pages.checkout.note_hint" as="span" className="text-xs text-ink-soft" />
        </Field>
      </Group>
      <Group n={3} k="pages.checkout.pay">
        <label className="flex cursor-pointer items-start gap-4 rounded border-2 border-accent bg-surface p-5">
          <input type="radio" name="payment" value="cod" defaultChecked className="mt-1 size-4 accent-[var(--accent)]" />
          <span className="flex-1">
            <span className="flex items-center gap-2 font-medium text-ink"><Icon name="cash" size={20} /><T k="pages.checkout.cod_title" /></span>
            <T k="pages.checkout.cod_line" as="span" className="mt-1 block text-sm text-ink-soft" />
          </span>
        </label>
        <p className="flex items-start gap-2 text-sm text-ink-soft"><Icon name="chat" size={18} className="mt-0.5" /><T k="pages.checkout.after" /></p>
      </Group>
      <input name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="absolute -left-[9999px] h-px w-px opacity-0" />
      {problem && <p role="alert" className="flex items-center gap-2 text-sm text-danger"><Icon name="alert" size={16} />{problem}</p>}
      <div className="flex flex-wrap gap-3">
        <button type="button" onClick={() => navigate("/bag")} className={`${cream} px-6 py-3.5 text-base`}><Icon name="back" size={18} /><T k="pages.checkout.back" /></button>
        <button type="submit" disabled={sending || lines.length === 0} data-testid="place-order" className={`flex-1 ${brown} px-6 py-3.5 text-base disabled:opacity-60 sm:flex-none sm:px-10`}>
          <T k={sending ? "pages.checkout.placing" : "pages.checkout.place"} />
        </button>
      </div>
    </form>
  );
}

function Group({ n, k, children }: { n: number; k: string; children: ReactNode }) {
  return (
    <fieldset className="flex flex-col gap-4">
      <legend className="mb-4 flex items-center gap-3 font-display text-2xl font-semibold text-ink">
        <span className="grid h-8 w-8 place-items-center rounded-full bg-accent font-body text-sm text-accent-ink">{n}</span>
        <T k={k} />
      </legend>
      {children}
    </fieldset>
  );
}

function Field({ id, k, children }: { id: string; k: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-2 text-sm">
      <label htmlFor={id} className="text-ink-soft"><T k={k} /></label>
      {children}
    </div>
  );
}
