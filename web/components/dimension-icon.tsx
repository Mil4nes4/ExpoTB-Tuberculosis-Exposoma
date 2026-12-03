// Íconos originales de las cuatro dimensiones del exposoma y del contexto
// sanitario (grupo del modelo que no es exposoma).
export const dimensionTone: Record<string, string> = {
  Externa: "#4f5d6b",
  Hogar: "#a04a14",
  Social: "#85600f",
  Biológica: "#2f6a45",
  "Contexto sanitario": "#5a4a86",
};
export const dimensionTint: Record<string, string> = {
  Externa: "#e9edf1",
  Hogar: "#f8e6d6",
  Social: "#f7ecd0",
  Biológica: "#e1eee5",
  "Contexto sanitario": "#ece8f4",
};

export function DimensionIcon({
  name,
  size = 22,
}: {
  name: string;
  size?: number;
}) {
  const common = {
    width: size,
    height: size,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.7,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true,
    focusable: false,
  };
  if (name === "Externa")
    return (
      <svg {...common}>
        <path d="M7 15h9.5a3.5 3.5 0 0 0 .4-6.98A5 5 0 0 0 7.2 9.3 3 3 0 0 0 7 15z" />
        <path d="M4 19h7M14 19h6" />
      </svg>
    );
  if (name === "Hogar")
    return (
      <svg {...common}>
        <path d="M3 11l9-7 9 7" />
        <path d="M5.5 10v10h13V10" />
        <path d="M12 18.2c-1.8 0-2.8-1.1-2.8-2.4 0-1.5 1.5-2.2 1.9-3.6 1.1.7 3.7 2.1 3.7 3.9 0 1.3-1 2.1-2.8 2.1z" />
      </svg>
    );
  if (name === "Social")
    return (
      <svg {...common}>
        <path d="M4 20V9l6-3v14" />
        <path d="M10 20v-9h10v9" />
        <path d="M2.5 20h19" />
        <path d="M7 10v.01M7 13v.01M7 16v.01M13.5 14v.01M16.5 14v.01M13.5 17v.01M16.5 17v.01" />
      </svg>
    );
  if (name === "Biológica")
    return (
      <svg {...common}>
        <rect
          x="3.5"
          y="8.5"
          width="17"
          height="7"
          rx="3.5"
          transform="rotate(-35 12 12)"
        />
        <path d="M9 12.6v.01M12.4 10.4v.01M14.6 13.2v.01" />
        <path d="M18.5 5.5l1.2-1.2M5.5 18.5l-1.2 1.2" />
      </svg>
    );
  if (name === "Contexto sanitario")
    return (
      <svg {...common}>
        <path d="M5 8.5V5h14v3.5" />
        <rect x="3.5" y="8.5" width="17" height="11.5" rx="1.5" />
        <path d="M12 11.5v5M9.5 14h5" />
      </svg>
    );
  return (
    <svg {...common}>
      <circle cx="12" cy="12" r="8" />
      <path d="M12 8v4l2.5 2" />
    </svg>
  );
}

export function DimensionBadge({
  name,
  size = 22,
}: {
  name: string;
  size?: number;
}) {
  return (
    <span
      className="dim-badge"
      style={{
        color: dimensionTone[name],
        background: dimensionTint[name],
        width: size + 14,
        height: size + 14,
      }}
    >
      <DimensionIcon name={name} size={size} />
    </span>
  );
}
