import { type ReactNode } from "react";
import { Link } from "react-router-dom";
import { Picture } from "../picture";

/**
 * A PHOTOGRAPH WITH ITS WORDS LAID DIRECTLY ON IT: the type and one button
 * sit over the lower half of the picture with no panel behind them — only
 * the photograph's own brown, deepened twice towards its foot so the words
 * stay readable over a busy picture (a grinder, a pile of beans). The three promises
 * under the hero are this, and so is every collection in the mosaic.
 *
 * A place whose photograph has not been given yet is the brown alone with
 * the same words on it, never an empty frame.
 */
export default function PhotoCard({ to, image, alt, className = "", record, testid, shade = false, children }: {
  to: string;
  /** A light photograph with words across its middle: deepen all of it. */
  shade?: boolean;
  image?: string;
  alt: string;
  className?: string;
  record?: string;
  testid?: string;
  children: ReactNode;
}) {
  return (
    <Link to={to} data-record={record} data-testid={testid} data-tilt=""
      className={`relative flex flex-col justify-end overflow-hidden rounded bg-[var(--photo-deep)] p-5 text-[var(--on-photo)] lg:p-6 ${className}`}>
      {image && <Picture src={image} alt={alt} width={900} height={1200} className="absolute inset-0 h-full w-full object-cover" />}
      <span className={`absolute inset-0 ${shade ? "bg-[var(--scrim)]" : "bg-[linear-gradient(0deg,var(--scrim),transparent_50%),linear-gradient(0deg,var(--scrim),transparent_75%)]"}`} />
      <span className="relative flex flex-col items-start gap-4 [text-shadow:0_1px_12px_var(--scrim)]">{children}</span>
    </Link>
  );
}
