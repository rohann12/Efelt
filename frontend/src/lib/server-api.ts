import "server-only";

const API = process.env.API_URL || process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000/api/v1";

/**
 * For server components (SEO-friendly catalogue pages). Returns null on 404 or
 * when the API is unreachable, so pages can render a friendly state.
 */
export async function serverGet<T>(path: string): Promise<T | null> {
  try {
    const res = await fetch(`${API}${path}`, { cache: "no-store" });
    if (!res.ok) return null;
    const json = (await res.json()) as { data: T };
    return json.data;
  } catch {
    return null;
  }
}
