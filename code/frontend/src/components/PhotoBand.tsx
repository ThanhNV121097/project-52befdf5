import { type ReactNode } from "react";
import { Picture } from "../picture";

/**
 * THE OVERLAID PROMISE CARD, AT FULL WIDTH: one photograph across the page
 * with a serif line and its buttons laid directly on its lower left, no panel
 * behind them — only the photograph's own brown deepening towards that
 * corner. `aside` sits at its lower right, where the hero keeps its round
 * arrows: one fact the page leads with (the discount, the opening hours).
 * It opens the pages of words (/subscribe, /about, /contact) the way the
 * hero opens the home page.
 */
export default function PhotoBand({ image, alt = "", children, aside, className = "" }: {
  image: string;
  alt?: string;
  children: ReactNode;
  aside?: ReactNode;
  className?: string;
}) {
  return (
    <section className={`relative flex min-h-[22rem] flex-col justify-end gap-6 overflow-hidden rounded bg-[var(--photo-deep)] p-6 text-[var(--on-photo)] lg:min-h-[34rem] lg:flex-row lg:items-end lg:justify-between lg:p-10 ${className}`}>
      <Picture src={image} alt={alt} loading="eager" motion="parallax" width={1600} height={800} className="absolute inset-0 h-full w-full object-cover" />
      <span className="absolute inset-0 bg-[linear-gradient(0deg,var(--scrim),transparent_80%),linear-gradient(90deg,var(--scrim),transparent_55%)]" />
      <div className="relative flex flex-col items-start gap-5 [text-shadow:0_1px_18px_var(--scrim)]">{children}</div>
      {aside && <div className="relative">{aside}</div>}
    </section>
  );
}
