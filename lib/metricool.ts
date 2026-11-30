const BASE = "https://app.metricool.com/api";

export type Brand = {
  id: number; // the blogId used on every other call
  label: string;
  tiktok?: string | null;
  instagram?: string | null;
  youtube?: string | null;
};

// GET against Metricool: token in a header, userId on every call. Throws a message safe to show staff.
export async function mc<T>(userId: string, token: string, path: string, params: Record<string, string> = {}): Promise<T> {
  const url = new URL(BASE + path);
  url.search = new URLSearchParams({ userId, ...params }).toString();
  const res = await fetch(url, {
    headers: { "X-Mc-Auth": token },
    signal: AbortSignal.timeout(15_000),
    cache: "no-store",
  });
  if (res.status === 401 || res.status === 403) throw new Error("Metricool rejected that token or user ID");
  if (!res.ok) throw new Error(`Metricool returned an error (${res.status})`);
  return res.json();
}

export async function listBrands(userId: string, token: string): Promise<Brand[]> {
  const brands = await mc<Brand[]>(userId, token, "/admin/simpleProfiles");
  if (!Array.isArray(brands)) throw new Error("Unexpected answer from Metricool");
  return brands;
}
