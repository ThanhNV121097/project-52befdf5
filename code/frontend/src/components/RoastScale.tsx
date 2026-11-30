import { useContent } from "../editable";
import type { Roast } from "../lib/shop";

const STEP: Record<Roast, number> = { light: 1, medium: 2, dark: 3 };
const FILL = ["bg-[var(--roast-light)]", "bg-[var(--roast-medium)]", "bg-[var(--roast-dark)]"];

/**
 * THE ROAST SCALE — three dots, filled up to the bean's roast, each in the
 * colour a bean is at that roast, with the word beside them. It is on every
 * card and every bean page, so "how dark" is read the same way everywhere.
 */
export default function RoastScale({ roast, className = "" }: { roast: Roast; className?: string }) {
  const word = useContent(`pages.shop.roasts.${roast}`);
  const scale = useContent("pages.shop.roast_scale");
  const n = STEP[roast] ?? 2;
  return (
    <span className={`inline-flex items-center gap-2 text-xs text-ink-soft ${className}`} aria-label={`${word} ${scale}`}>
      <span className="flex gap-1" aria-hidden="true">
        {FILL.map((fill, i) => (
          <span key={fill} className={`h-2 w-2 rounded-full ${i < n ? fill : "bg-[var(--roast-empty)]"}`} />
        ))}
      </span>
      <span aria-hidden="true">{word}</span>
    </span>
  );
}
