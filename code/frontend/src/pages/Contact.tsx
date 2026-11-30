import { type ReactNode } from "react";
import { T, useContent } from "../editable";
import { usePageMeta } from "../seo";
import { useCollection } from "../data";
import ContactForm from "../components/ContactForm";
import { digits } from "../components/ContactDock";
import Icon, { type IconName } from "../components/Icon";
import MapEmbed from "../components/MapEmbed";
import { Picture } from "../picture";
import PhotoBand from "../components/PhotoBand";
import { brown, cream } from "../components/ProductCard";
import SectionHead from "../components/SectionHead";
import SocialIcon from "../components/SocialIcon";

interface Faq { id: string; q: string; a: string }

/**
 * HOW TO REACH THE ROASTERY. A photograph band with its line on it; then the
 * five ways in — phone, Zalo, email, the address and the hours, exactly as
 * the owner gave them, each with its icon and its action — beside the
 * message form; the map; and the questions people ask most.
 */
export default function Contact() {
  usePageMeta("pages.contact.title", "pages.contact.description");
  const phone = useContent("contact.phone");
  const zalo = useContent("contact.zalo");
  const email = useContent("contact.email");
  const address = useContent("contact.address");
  const hours = useContent("contact.hours");
  const faqs = useCollection<Faq>("faqs", { pageSize: 20 }).items;
  const row = (icon: IconName, k: string, value: string, action?: ReactNode) => (
    <li className="flex items-start gap-4 border-b border-line py-5">
      <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-surface text-accent"><Icon name={icon} size={20} /></span>
      <div className="min-w-0 flex-1">
        <T k={k} as="p" className="text-xs uppercase tracking-wider text-ink-soft" />
        <p className="mt-1 text-lg text-ink">{value}</p>
      </div>
      {action}
    </li>
  );
  const link = "self-center whitespace-nowrap text-sm font-medium text-accent underline-offset-4 hover:underline";
  return (
    <div className="pt-8">
      <PhotoBand image="/images/contact-shop.jpg" aside={hours && (
        <p className="flex items-center gap-2 rounded-[var(--radius-sm)] bg-[var(--pill-dark)] px-5 py-3 text-sm"><Icon name="hours" size={18} /><span><T k="pages.contact.hours" />: {hours}</span></p>
      )}>
        <T k="pages.contact.band_title" as="h1" className="max-w-[16ch] font-display text-[length:var(--size-h1)] font-semibold leading-[1.08]" />
        <div className="flex flex-wrap gap-3">
          {phone && <a href={`tel:${digits(phone)}`} data-testid="contact-phone" className={`gap-2 ${cream}`}><Icon name="phone" size={18} /><T k="pages.contact.call" /></a>}
          {zalo && <a href={`https://zalo.me/${digits(zalo)}`} target="_blank" rel="noreferrer" data-testid="contact-zalo" className={`gap-2 ${brown}`}><SocialIcon network="zalo" size={18} /><T k="pages.contact.message" /></a>}
        </div>
      </PhotoBand>

      <section className="pt-24">
        <SectionHead k="pages.contact.ways" />
        <div className="flex flex-col gap-14 lg:flex-row lg:items-start lg:gap-16">
          <ul className="border-t border-line lg:w-1/2">
            {phone && row("phone", "pages.contact.phone", phone, <a href={`tel:${digits(phone)}`} className={link}><T k="pages.contact.call" /></a>)}
            {zalo && row("chat", "pages.contact.zalo", zalo, <a href={`https://zalo.me/${digits(zalo)}`} target="_blank" rel="noreferrer" className={link}><T k="pages.contact.message" /></a>)}
            {email && row("mail", "pages.contact.email", email, <a href={`mailto:${email}`} className={link}><T k="pages.contact.write" /></a>)}
            {address && row("address", "pages.contact.address", address, <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`} target="_blank" rel="noreferrer" className={link}><T k="pages.contact.directions" /></a>)}
            {hours && row("hours", "pages.contact.hours", hours)}
          </ul>
          <div className="rounded bg-surface p-6 lg:w-1/2 lg:p-8">
            <T k="pages.contact.form_title" as="h2" className="font-display text-2xl font-semibold text-ink" />
            <T k="pages.contact.form_line" as="p" className="mb-6 mt-1 text-sm text-ink-soft" />
            <ContactForm />
          </div>
        </div>
      </section>

      {address && (
        <section className="pt-24">
          <SectionHead k="pages.contact.map" />
          <div className="grid gap-6 lg:grid-cols-[2fr_1fr]">
            <div className="relative h-[26rem] overflow-hidden rounded bg-surface">
              <Picture src="/images/contact-street.jpg" alt="" width={1280} height={960} className="absolute inset-0 h-full w-full object-cover" />
              <MapEmbed className="absolute inset-0 h-full" />
            </div>
            <div className="flex flex-col justify-between gap-8 rounded bg-surface p-6 lg:p-8">
              <div className="flex flex-col gap-4">
                <span className="grid h-11 w-11 place-items-center rounded-full bg-ground text-accent"><Icon name="address" size={20} /></span>
                <p className="font-display text-2xl font-semibold leading-snug text-ink">{address}</p>
                <p className="flex items-center gap-2 text-sm text-ink-soft"><Icon name="hours" size={16} />{hours}</p>
              </div>
              <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`} target="_blank" rel="noreferrer" className={`gap-2 ${brown}`}><Icon name="arrow-out" size={16} /><T k="pages.contact.directions" /></a>
            </div>
          </div>
        </section>
      )}

      {faqs.length > 0 && (
        <section className="pt-24">
          <SectionHead k="pages.contact.faq" />
          <div className="mx-auto max-w-3xl divide-y divide-line border-y border-line">
            {faqs.map((f) => (
              <details key={f.id} data-record={`faqs:${f.id}`} className="group py-5">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-display text-xl font-semibold text-ink">
                  {f.q}<span className="shrink-0 text-ink-soft transition-transform group-open:rotate-45"><Icon name="plus" size={20} /></span>
                </summary>
                <p className="mt-3 max-w-[65ch] leading-relaxed text-ink-soft">{f.a}</p>
              </details>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
