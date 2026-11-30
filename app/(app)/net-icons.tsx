import type { SVGProps } from "react";

// Network logos, drawn as inline SVG so there are no image files to host.
// Instagram and TikTok follow the text colour, so they turn white on the dark active row.
export function NetIcon({ network, className = "h-6 w-6", ...rest }: { network: string } & SVGProps<SVGSVGElement>) {
  const p = { viewBox: "0 0 24 24", className, "aria-hidden": true, ...rest };
  switch (network) {
    case "facebook":
      return (
        <svg {...p}>
          <circle cx="12" cy="12" r="12" fill="#1877f2" />
          <path d="M13.4 19.5v-6.1h2l.3-2.4h-2.3V9.5c0-.7.2-1.1 1.2-1.1h1.2V6.3c-.2 0-.9-.1-1.8-.1-1.8 0-3 1.1-3 3.1V11H8.9v2.4H11v6.1z" fill="#fff" />
        </svg>
      );
    case "instagram":
      return (
        <svg {...p} fill="none" stroke="currentColor" strokeWidth="2">
          <rect x="3.5" y="3.5" width="17" height="17" rx="5" />
          <circle cx="12" cy="12" r="4" />
          <circle cx="17.2" cy="6.8" r="1" fill="currentColor" stroke="none" />
        </svg>
      );
    case "linkedin":
      return (
        <svg {...p}>
          <rect x="2" y="2" width="20" height="20" rx="3" fill="#0a66c2" />
          <path d="M6.9 9.8h2.4V17H6.9zM8.1 6.2a1.4 1.4 0 110 2.8 1.4 1.4 0 010-2.8zM10.8 9.8h2.3v1c.4-.7 1.2-1.2 2.4-1.2 2.4 0 2.9 1.6 2.9 3.7V17h-2.4v-3.3c0-.8 0-1.8-1.1-1.8s-1.3.8-1.3 1.7V17h-2.4z" fill="#fff" />
        </svg>
      );
    case "tiktok":
      return (
        <svg {...p}>
          <path d="M19 8.2c-1.5 0-2.8-.6-3.7-1.6v6.3a5.3 5.3 0 11-4.5-5.2v2.7a2.6 2.6 0 102 2.5V2.5h2.7c.2 1.8 1.6 3.100 3.500 3.300z" fill="currentColor" />
        </svg>
      );
    case "youtube":
      return (
        <svg {...p}>
          <rect x="1.5" y="4.5" width="21" height="15" rx="4" fill="#ff0000" />
          <path d="M10 9l5.2 3-5.2 3z" fill="#fff" />
        </svg>
      );
    default:
      return (
        <svg {...p}>
          <circle cx="12" cy="12" r="10" fill="#9a97ab" />
        </svg>
      );
  }
}
