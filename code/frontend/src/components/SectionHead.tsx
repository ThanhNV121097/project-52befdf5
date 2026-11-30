import { T } from "../editable";

/**
 * THE HEAD OF EVERY BAND, CENTRED: a serif heading over two short lines of
 * small text, both in the middle of the page. Everything under it — the
 * cards, the mosaic — runs the full measure, and this is what the eye finds
 * first in each band.
 *
 * Its words are `title` and `line` under `k`.
 */
export default function SectionHead({ k }: { k: string }) {
  return (
    <div className="mx-auto mb-10 max-w-[34rem] text-center">
      <T k={`${k}.title`} as="h2" className="text-[length:var(--size-h2)] leading-[1.1] text-ink" />
      <T k={`${k}.line`} as="p" className="mx-auto mt-3 max-w-[26rem] text-sm leading-relaxed text-ink-soft" />
    </div>
  );
}
