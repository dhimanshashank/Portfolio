/** Shared by the header (client) and footer/sections (server). */

export const NAV = [
  { href: "/work", label: "Work" },
  { href: "/writing", label: "Writing" },
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
] as const;

export function CubeIcon({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden>
      {/* Subtle dimensional shading on top & right isometric faces */}
      <path d="M12 2.8 20.2 7.4 12 12 3.8 7.4Z" fill="currentColor" fillOpacity="0.12" />
      <path d="M20.2 7.4v9.2L12 21.2V12Z" fill="currentColor" fillOpacity="0.2" />
      {/* Crisp isometric cube wireframe */}
      <path
        d="M12 2.8 20.2 7.4v9.2L12 21.2 3.8 16.6V7.4Z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path
        d="M3.8 7.4 12 12l8.2-4.6M12 12v9.2"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Signature burnt-orange floating beacon tile on the top face */}
      <path d="M12 5.2 15.1 7 12 8.8 8.9 7Z" fill="var(--signal-cta)" />
    </svg>
  );
}
