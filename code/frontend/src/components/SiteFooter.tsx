import { Link } from "react-router-dom";
import { T, useContent } from "../editable";
import { useCollection } from "../data";
import type { Department } from "../lib/shop";
import { digits } from "./ContactDock";
import Icon from "./Icon";
import LogoMark from "./LogoMark";
import PhotoCredits from "./PhotoCredits";
import SocialIcon from "./SocialIcon";

/**
 * THE FOOTER, on the cream: the mark, the name in the serif and one line at
 * the left; then the origins, the help links and where to find the roastery
 * — the owner's own address, hours, phone, Zalo and email, each with its
 * icon. The stock photographs' credits sit at its foot, small.
 */
export default function SiteFooter() {
  const origins = useCollection<Department>("categories", { pageSize: 24 }).items;
  const phone = useContent("contact.phone");
  const zalo = useContent("contact.zalo");
  const email = useContent("contact.email");
  const zaloLabel = useContent("contact.dock.zalo");
  const line = "flex items-start gap-2.5 text-ink-soft hover:text-ink";
  return (
    <footer className="mt-24 bg-surface pb-[var(--dock-space)] text-ink lg:pb-0">
      <div className="mx-auto grid max-w-page gap-10 px-[var(--gutter)] py-14 text-sm md:grid-cols-2 lg:grid-cols-[4fr_2fr_2fr_3fr] lg:gap-12">
        <div>
          <p className="flex items-center gap-2 font-display text-3xl font-semibold tracking-tight">
            <LogoMark className="h-8 w-8" /><T k="site.name" />
          </p>
          <T k="footer.line" as="p" className="mt-4 max-w-[38ch] leading-relaxed text-ink-soft" />
          {zalo && (
            <a href={`https://zalo.me/${digits(zalo)}`} target="_blank" rel="noreferrer" aria-label={zaloLabel}
              className="mt-5 inline-grid h-10 w-10 place-items-center rounded-full bg-ground text-ink hover:opacity-80">
              <SocialIcon network="zalo" size={20} />
            </a>
          )}
        </div>
        {origins.length > 0 && (
          <nav aria-label="Origins">
            <T k="footer.departments" as="p" className="mb-3 font-medium" />
            <ul className="flex flex-col gap-2">
              {origins.map((d) => (
                <li key={d.id}><Link to={`/shop?category=${d.id}`} className="text-ink-soft hover:text-ink">{d.name}</Link></li>
              ))}
            </ul>
          </nav>
        )}
        <nav aria-label="Help">
          <T k="footer.help" as="p" className="mb-3 font-medium" />
          <ul className="flex flex-col gap-2">
            <li><Link to="/subscribe" className="text-ink-soft hover:text-ink"><T k="footer.monthly" /></Link></li>
            <li><Link to="/about" className="text-ink-soft hover:text-ink"><T k="footer.story" /></Link></li>
            <li><Link to="/contact" className="text-ink-soft hover:text-ink"><T k="footer.contact" /></Link></li>
            <li><Link to="/bag" className="text-ink-soft hover:text-ink"><T k="footer.bag" /></Link></li>
            <li><Link to="/admin" className="text-ink-soft hover:text-ink"><T k="footer.admin" /></Link></li>
          </ul>
        </nav>
        <div>
          <T k="footer.visit" as="p" className="mb-3 font-medium" />
          <ul className="flex flex-col gap-2.5">
            <li className="flex items-start gap-2.5 text-ink-soft"><Icon name="address" size={18} className="mt-0.5" /><T k="contact.address" /></li>
            <li className="flex items-start gap-2.5 text-ink-soft"><Icon name="hours" size={18} className="mt-0.5" /><T k="contact.hours" /></li>
            {phone && <li><a href={`tel:${digits(phone)}`} className={line}><Icon name="phone" size={18} className="mt-0.5" /><span className="tabular-nums">{phone}</span></a></li>}
            {email && <li><a href={`mailto:${email}`} className={line}><Icon name="mail" size={18} className="mt-0.5" />{email}</a></li>}
          </ul>
        </div>
      </div>
      <div className="mx-auto max-w-page px-[var(--gutter)] pb-8">
        <PhotoCredits className="text-xs text-ink-soft" />
      </div>
    </footer>
  );
}
