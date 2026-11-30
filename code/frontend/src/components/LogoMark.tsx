/**
 * Hạt Mộc's mark: a coffee bean, drawn as an oval tilted on its axis with
 * the crease down its middle — the one shape every bag on the shelf holds.
 * currentColor, so it is cream over the hero photograph and brown on white.
 * public/favicon.svg is the same mark.
 */
export default function LogoMark({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
      <ellipse cx="16" cy="16" rx="9.5" ry="13" transform="rotate(32 16 16)" />
      <path d="M10.4 7.6c5.6 3.4 3.4 10.8 11.2 16.8" transform="rotate(0 16 16)" />
    </svg>
  );
}
