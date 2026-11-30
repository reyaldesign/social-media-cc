// Network colours and short labels. No imports on purpose: client components use this too.
export const NET_COLOR: Record<string, string> = {
  facebook: "#1877f2",
  instagram: "#e1306c",
  tiktok: "#111111",
  youtube: "#ff0000",
  linkedin: "#0a66c2",
};
export const NET_SHORT: Record<string, string> = { facebook: "f", instagram: "ig", tiktok: "tt", youtube: "yt", linkedin: "in" };

// Darker shades for network names shown as small text: the logo colours above are 4.0 to 4.3:1 on white, text needs 4.5:1.
export const NET_TEXT: Record<string, string> = {
  facebook: "#1259c3",
  instagram: "#c2185b",
  tiktok: "#111111",
  youtube: "#c40000",
  linkedin: "#0a66c2",
};
