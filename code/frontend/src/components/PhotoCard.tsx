import { type ReactNode } from "react";
import { Link } from "react-router-dom";
import { Picture } from "../picture";

/**
 * A PHOTOGRAPH WITH ITS WORDS LAID DIRECTLY ON IT: the type and one button
 * sit over the lower half of the picture with no panel behind them — only
 * the photograph's own brown, deepened towards its foot. The three promises
 * under the hero are this, and so is every collection in the mosaic.
 *
 * A place whose photograph has not been given yet is the brown alone with
 * the same words on it, never an empty frame.
 */
export default function PhotoCard({ to, image, alt, className = "", record, testid, children }: {
  to: string;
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
      <span className="absolute inset-0 bg-[linear-gradient(0deg,var(--scrim),transparent_65%)]" />
      <span className="relative flex flex-col items-start gap-4">{children}</span>
    </Link>
  );
}
