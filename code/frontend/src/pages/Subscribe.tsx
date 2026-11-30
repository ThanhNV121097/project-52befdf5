import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { T, useContent, useList } from "../editable";
import { usePageMeta } from "../seo";
import { useCollection } from "../data";
import { formatPrice } from "../lib/format";
import { startSubscription } from "../lib/mock/orders";
import { GRINDS, SIZES, priceFor, useTerms, type Grind, type Product, type Size } from "../lib/shop";
import { sendEnquiry } from "../site";
import Chips from "../components/Chips";
import { digits } from "../components/ContactDock";
import Icon, { type IconName } from "../components/Icon";
import PhotoBand from "../components/PhotoBand";
import { brown, cream } from "../components/ProductCard";
import QuantityStepper from "../components/QuantityStepper";
import SectionHead from "../components/SectionHead";
import Select from "../components/Select";

const CHOICE = "roasters-choice";

/**
 * MONTHLY DELIVERY — the owner's "Đăng ký giao cà phê định kỳ mỗi tháng".
 * Opens on a photograph band with its line laid on it; then the builder:
 * a bean (or the roaster's choice), a size, a grind and how many bags, with
 * the monthly price set large beside it and recalculated as each is chosen;
 * then where it goes and the pair. Customers have no accounts, so it runs on
 * a phone number: pausing and stopping are a call or a Zalo message.
 */
export default function Subscribe() {
  usePageMeta("pages.subscribe.title", "pages.subscribe.description");
  const terms = useTerms();
  const beans = useCollection<Product>("products", { where: { status: "live" }, pageSize: 50 }).items;
  const steps = useList<{ title: string; text: string; icon: IconName }>("pages.subscribe.steps");
  const choiceWord = useContent("pages.subscribe.choice");
  const pick = useContent("pages.subscribe.district_pick");
  const needDistrict = useContent("pages.subscribe.need_district");
  const zalo = useContent("contact.zalo");
  const sizeWords = { "250g": useContent("pages.product.sizes.250g"), "500g": useContent("pages.product.sizes.500g") };
  const grindWords: Record<Grind, string> = {
    whole: useContent("pages.product.grinds.whole"),
    phin: useContent("pages.product.grinds.phin"),
    "pour-over": useContent("pages.product.grinds.pour-over"),
    espresso: useContent("pages.product.grinds.espresso"),
  };
  const [bean, setBean] = useState(CHOICE);
  const [size, setSize] = useState<Size>("250g");
  const [grind, setGrind] = useState<Grind>("phin");
  const [bags, setBags] = useState(2);
  const [district, setDistrict] = useState("");
  const [problem, setProblem] = useState("");
  const [done, setDone] = useState(false);

  const chosen = beans.find((b) => b.id === bean);
  // The roaster's choice is priced as the average 250 g / 500 g bag on sale.
  const avg = (s: Size) => (beans.length ? Math.round(beans.reduce((sum, b) => sum + priceFor(b, s), 0) / beans.length / 1000) * 1000 : 0);
  const unit = chosen ? priceFor(chosen, size) : avg(size);
  const discount = terms?.sub_discount ?? 0;
  const full = unit * bags;
  const monthly = Math.round((full * (100 - discount)) / 100 / 1000) * 1000;

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!district) { setProblem(needDistrict); return; }
    const data = new FormData(e.currentTarget);
    const value = (k: string) => String(data.get(k) ?? "").trim();
    const who = { name: value("name"), phone: value("phone"), address: value("address"), district };
    startSubscription({ bean: chosen ? chosen.id : "", size, grind, bags, monthly }, who);
    await sendEnquiry({
      name: who.name, reply_to: who.phone,
      message: `Monthly delivery: ${bags} × ${chosen ? chosen.name : choiceWord} (${sizeWords[size]} · ${grindWords[grind]}) — ${formatPrice(monthly)} a month`,
      details: { address: `${who.address}, ${district}` },
    }).catch(() => undefined);
    setDone(true);
  }

  const input = "w-full appearance-none rounded-[var(--radius-sm)] border border-field bg-ground px-4 py-3 text-ink";
  return (
    <div className="pt-8">
      <PhotoBand image="/images/subscribe-band.jpg" aside={terms && terms.sub_discount > 0 && (
        <p data-record="shop:hat-moc" className="rounded-[var(--radius-sm)] bg-[var(--pill-dark)] px-5 py-3 text-sm"><span className="font-display text-4xl font-semibold tabular-nums">{terms.sub_discount}%</span> <T k="pages.subscribe.off" /></p>
      )}>
        <T k="pages.subscribe.band_title" as="h1" className="max-w-[16ch] font-display text-[length:var(--size-h1)] font-semibold leading-[1.08]" />
        <a href="#builder" className={cream}><T k="pages.subscribe.band_cta" /></a>
      </PhotoBand>

      <section id="builder" className="scroll-mt-8 pt-24">
        <SectionHead k="pages.subscribe.builder" />
        {done ? (
          <div data-testid="sub-confirmed" className="mx-auto max-w-xl rounded bg-surface p-10 text-center">
            <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-accent text-accent-ink"><Icon name="done" size={26} /></span>
            <T k="pages.subscribe.confirmed_title" as="h2" className="mt-5 font-display text-3xl font-semibold text-ink" />
            <T k="pages.subscribe.confirmed_line" as="p" className="mt-2 text-sm text-ink-soft" />
            <p className="mt-6 font-display text-4xl font-semibold tabular-nums text-ink">{formatPrice(monthly)}</p>
            <Link to="/shop" className={`mt-8 ${brown}`}><T k="pages.subscribe.confirmed_more" /></Link>
          </div>
        ) : (
          <form onSubmit={(e) => void submit(e)} className="flex flex-col gap-12 lg:flex-row lg:items-start lg:gap-16">
            <div className="flex min-w-0 flex-1 flex-col gap-8">
              <div className="flex flex-col gap-2">
                <label htmlFor="sub-bean" className="text-xs font-medium uppercase tracking-wider text-ink-soft"><T k="pages.subscribe.bean" /></label>
                <Select id="sub-bean" value={bean} onChange={setBean} className="[&>button]:min-h-[50px] [&>button]:bg-ground [&>button]:text-base"
                  options={[{ value: CHOICE, label: choiceWord }, ...beans.filter((b) => (b.stock ?? 0) > 0).map((b) => ({ value: b.id, label: b.name }))]} />
                {bean === CHOICE ? <T k="pages.subscribe.choice_line" as="p" className="text-sm text-ink-soft" />
                  : chosen?.notes && <p className="text-sm text-ink-soft">{chosen.notes.join(" · ")}</p>}
              </div>
              <Chips label={<T k="pages.subscribe.size" />} testid="sub-size" value={size} onChange={(v) => setSize(v as Size)}
                options={SIZES.map((s) => ({ value: s, label: sizeWords[s], sub: formatPrice(chosen ? priceFor(chosen, s) : avg(s)) }))} />
              <Chips label={<T k="pages.subscribe.grind" />} testid="sub-grind" value={grind} onChange={(v) => setGrind(v as Grind)}
                options={GRINDS.map((g) => ({ value: g, label: grindWords[g] }))} />
              <div className="flex flex-col gap-2">
                <T k="pages.subscribe.bags" as="span" className="text-xs font-medium uppercase tracking-wider text-ink-soft" />
                <QuantityStepper value={bags} onChange={setBags} max={6} />
              </div>
              <fieldset className="flex flex-col gap-4 border-t border-line pt-8">
                <legend className="mb-4 font-display text-2xl font-semibold text-ink"><T k="pages.subscribe.who" /></legend>
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="flex flex-col gap-2 text-sm"><T k="pages.subscribe.name" className="text-ink-soft" /><input id="sub-name" name="name" required autoComplete="name" className={input} /></label>
                  <label className="flex flex-col gap-2 text-sm"><T k="pages.subscribe.phone" className="text-ink-soft" /><input id="sub-phone" name="phone" type="tel" required autoComplete="tel" className={input} /></label>
                </div>
                <div className="grid gap-4 sm:grid-cols-[2fr_1fr]">
                  <label className="flex flex-col gap-2 text-sm"><T k="pages.subscribe.address" className="text-ink-soft" /><input id="sub-address" name="address" required autoComplete="street-address" className={input} /></label>
                  <div className="flex flex-col gap-2 text-sm">
                    <label htmlFor="sub-district" className="text-ink-soft"><T k="pages.subscribe.district" /></label>
                    <Select id="sub-district" value={district} onChange={(v) => { setDistrict(v); setProblem(""); }} placeholder={pick}
                      options={(terms?.districts ?? []).map((d) => ({ value: d, label: d }))} className="[&>button]:min-h-[50px] [&>button]:bg-ground [&>button]:text-base" />
                  </div>
                </div>
                {problem && <p role="alert" className="flex items-center gap-2 text-sm text-danger"><Icon name="alert" size={16} />{problem}</p>}
              </fieldset>
            </div>

            <aside className="rounded bg-surface p-6 lg:sticky lg:top-6 lg:w-96 lg:shrink-0 lg:p-8" data-record="shop:hat-moc">
              <T k="pages.subscribe.price_label" as="p" className="text-xs font-medium uppercase tracking-wider text-ink-soft" />
              <p data-testid="sub-price" className="mt-2 font-display text-5xl font-semibold tabular-nums tracking-tight text-ink">{formatPrice(monthly)}</p>
              {discount > 0 && (
                <p className="mt-2 text-sm text-ink-soft"><T k="pages.subscribe.before" /> <span className="tabular-nums line-through">{formatPrice(full)}</span> · <span className="tabular-nums font-medium text-accent">{discount}%</span> <T k="pages.subscribe.off" /></p>
              )}
              <ul className="mt-6 flex flex-col gap-3 border-t border-line pt-5 text-sm text-ink">
                <li className="flex items-center gap-3"><Icon name="package" size={18} className="text-ink-soft" /><span className="tabular-nums">{bags} × {sizeWords[size]}</span> · {grindWords[grind]}</li>
                {terms && <li className="flex items-center gap-3"><Icon name="date" size={18} className="text-ink-soft" /><span><T k="pages.subscribe.ships" /> <span className="tabular-nums">{terms.sub_ship_day}</span> <T k="pages.subscribe.of_month" /></span></li>}
                <li className="flex items-center gap-3"><Icon name="cash" size={18} className="text-ink-soft" /><T k="pages.checkout.cod_title" /></li>
              </ul>
              <div className="mt-6 flex gap-3">
                {zalo && <a href={`https://zalo.me/${digits(zalo)}`} target="_blank" rel="noreferrer" className={`flex-1 bg-ground ${cream}`}><T k="pages.subscribe.zalo" /></a>}
                <button type="submit" data-testid="sub-submit" className={`flex-1 ${brown}`}><T k="pages.subscribe.submit" /></button>
              </div>
            </aside>
          </form>
        )}
      </section>

      <section className="pt-24">
        <SectionHead k="pages.subscribe.rules" />
        <ol className="grid gap-px overflow-hidden rounded bg-line sm:grid-cols-2 lg:grid-cols-4">
          {steps.map((s, i) => (
            <li key={s.title} className="flex flex-col gap-3 bg-ground p-6 lg:p-8">
              <span className="flex items-center justify-between text-accent"><Icon name={s.icon} size={26} /><span className="font-display text-2xl font-semibold tabular-nums text-ink-soft">{i + 1}</span></span>
              <T k={`pages.subscribe.steps.${i}.title`} as="h3" className="font-display text-xl font-semibold text-ink" />
              <T k={`pages.subscribe.steps.${i}.text`} as="p" className="text-sm leading-relaxed text-ink-soft" />
            </li>
          ))}
        </ol>
        {terms && <p data-record="shop:hat-moc" className="mx-auto mt-8 max-w-[65ch] text-center text-sm leading-relaxed text-ink-soft">{terms.sub_rules}</p>}
      </section>
    </div>
  );
}
