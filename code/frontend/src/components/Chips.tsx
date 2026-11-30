import { type ReactNode } from "react";

export interface Chip {
  value: string;
  label: ReactNode;
  /** A second line under the label — a size's price. */
  sub?: ReactNode;
  disabled?: boolean;
}

/**
 * ONE CHOICE AMONG A FEW, as a row of chips that is the radio group it
 * looks like: a bag size with its price under it, a grind, a roast. Each
 * chip carries `data-testid="<testid>-<value>"` so a journey can press it.
 * The chosen chip is filled brown — the accent of the template's pair.
 */
export default function Chips({ label, options, value, onChange, testid, className = "", allowNone = false }: {
  label?: ReactNode;
  options: readonly Chip[];
  value: string;
  onChange: (value: string) => void;
  testid: string;
  className?: string;
  /** Pressing the chosen chip again clears it (a filter). */
  allowNone?: boolean;
}) {
  return (
    <fieldset className={`flex flex-col gap-2 ${className}`}>
      {label && <legend className="mb-2 text-xs font-medium uppercase tracking-wider text-ink-soft">{label}</legend>}
      <div className="flex flex-wrap gap-2" role="radiogroup">
        {options.map((o) => {
          const on = o.value === value;
          return (
            <button key={o.value} type="button" role="radio" aria-checked={on} disabled={o.disabled}
              data-testid={`${testid}-${o.value}`}
              onClick={() => onChange(on && allowNone ? "" : o.value)}
              className={`flex min-h-11 flex-col items-start justify-center rounded-[var(--radius-sm)] border px-4 py-2 text-left text-sm transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${on ? "border-accent bg-accent text-accent-ink" : "border-line bg-ground text-ink hover:border-accent"}`}>
              <span className="whitespace-nowrap font-medium">{o.label}</span>
              {o.sub && <span className={`whitespace-nowrap text-xs tabular-nums ${on ? "text-accent-ink" : "text-ink-soft"}`}>{o.sub}</span>}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}
