import type { NavItem } from "@/lib/nav";

// Miniaturas decorativas de cada página para el menú ampliado.
export function NavArt({ kind }: { kind: NavItem["art"] }) {
  const common = { viewBox: "0 0 160 100", "aria-hidden": true } as const;
  switch (kind) {
    case "explorer":
      return (
        <svg {...common}>
          <g fill="#b24a2a">
            <rect x="14" y="58" width="16" height="30" />
            <rect x="36" y="40" width="16" height="48" />
            <rect x="58" y="22" width="16" height="66" />
            <rect x="80" y="48" width="16" height="40" />
            <rect x="102" y="34" width="16" height="54" />
            <rect x="124" y="64" width="16" height="24" />
          </g>
          <path d="M10 88H150" stroke="#2b2520" strokeWidth="2" />
        </svg>
      );
    case "predict":
      return (
        <svg {...common}>
          <g stroke="#2b2520" strokeWidth="3" strokeLinecap="round">
            <path d="M16 24H144" />
            <path d="M16 50H144" />
            <path d="M16 76H144" />
          </g>
          <g fill="#d9732f" stroke="#fff" strokeWidth="2">
            <circle cx="46" cy="24" r="8" />
            <circle cx="104" cy="50" r="8" />
            <circle cx="72" cy="76" r="8" />
          </g>
        </svg>
      );
    case "compare":
      return (
        <svg {...common}>
          <g fill="#7a8a99">
            <rect x="14" y="62" width="22" height="26" />
            <rect x="44" y="40" width="22" height="48" />
            <rect x="74" y="30" width="22" height="58" />
            <rect x="104" y="48" width="22" height="40" />
          </g>
          <path d="M10 88H150" stroke="#2b2520" strokeWidth="2" />
        </svg>
      );
    case "explain":
      return (
        <svg {...common}>
          <g fill="#2f5f8f">
            <rect x="14" y="14" width="120" height="14" rx="3" />
            <rect x="14" y="40" width="88" height="14" rx="3" />
            <rect x="14" y="66" width="56" height="14" rx="3" />
          </g>
          <path d="M10 10V90" stroke="#2b2520" strokeWidth="2" />
        </svg>
      );
    default:
      return (
        <svg {...common}>
          <g fill="none" stroke="#d9732f" strokeWidth="5" strokeLinecap="round">
            <circle cx="80" cy="50" r="30" strokeDasharray="1 9" />
            <circle cx="80" cy="50" r="16" strokeDasharray="1 8" />
          </g>
          <circle cx="80" cy="50" r="4" fill="#d9732f" />
        </svg>
      );
  }
}
