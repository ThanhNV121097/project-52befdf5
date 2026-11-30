import { type ReactNode } from "react";
import { Picture } from "../picture";

/**
 * THE OVERLAID PROMISE CARD, AT FULL WIDTH: one photograph across the page
 * with a serif line and one button laid directly on its lower half, no panel
 * behind them — only the photograph's own brown deepening towards its foot.
 * It opens the pages of words (/subscribe, /about, /contact) the way the
 * hero opens the home page.
 */
export default function PhotoBand({ image, alt = "", children, className = "" }: {
  image: string;
  alt?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={`relative flex min-h-[20rem] flex-col justify-end overflow-hidden rounded bg-[var(--photo-deep)] p-6 text-[var(--on-photo)] lg:min-h-[24rem] lg:p-10 ${className}`}>
      <Picture src={image} alt={alt} loading="eager" motion="parallax" width={1600} height={800} className="absolute inset-0 h-full w-full object-cover" />
      <span className="absolute inset-0 bg-[linear-gradient(0deg,var(--scrim),transparent_80%),linear-gradient(90deg,var(--scrim),transparent_55%)]" />
      <div className="relative flex flex-col items-start gap-5">{children}</div>
    </section>
  );
}
