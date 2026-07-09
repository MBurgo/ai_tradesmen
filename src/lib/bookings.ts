/**
 * Booking store — the "tradie's side" of the loop.
 *
 * When the AI front desk books a job, it lands here, and the tradie sees it in
 * their Job Inbox (/dashboard). Persistence uses a Redis REST API (Vercel KV or
 * Upstash) when configured — it's dependency-free, just env vars — and falls
 * back to in-memory for local dev so nothing breaks without a database.
 */

export interface Booking {
  id: string;
  createdAt: string; // ISO
  tenantId: string;
  name?: string;
  phone?: string;
  suburb?: string;
  inServiceArea?: boolean;
  job: string;
  isEmergency: boolean;
  preferredTime?: string;
  status: "new" | "confirmed" | "completed";
  source: "ai-live" | "ai-demo";
}

const REST_URL =
  process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const REST_TOKEN =
  process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;

/** Is a real datastore connected? Used to show an honest banner in the UI. */
export const hasPersistentStore = Boolean(REST_URL && REST_TOKEN);

// In-memory fallback (per serverless instance — fine for local dev / demos).
const memory: Booking[] = [];

async function redis(command: (string | number)[]): Promise<unknown> {
  if (!REST_URL || !REST_TOKEN) return null;
  const res = await fetch(REST_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${REST_TOKEN}`,
      "content-type": "application/json",
    },
    body: JSON.stringify(command),
    cache: "no-store",
  });
  if (!res.ok) {
    throw new Error(`Redis REST error ${res.status}: ${await res.text()}`);
  }
  const data = (await res.json()) as { result?: unknown };
  return data.result;
}

function key(tenantId: string) {
  return `bookings:${tenantId}`;
}

export function newBookingId(): string {
  return (
    Date.now().toString(36) + Math.random().toString(36).slice(2, 7)
  ).toUpperCase();
}

export async function saveBooking(b: Booking): Promise<void> {
  if (hasPersistentStore) {
    // Newest first.
    await redis(["LPUSH", key(b.tenantId), JSON.stringify(b)]);
    return;
  }
  memory.unshift(b);
}

export async function listBookings(tenantId: string): Promise<Booking[]> {
  if (hasPersistentStore) {
    const raw = (await redis(["LRANGE", key(tenantId), 0, 200])) as
      | string[]
      | null;
    if (!raw) return [];
    return raw
      .map((s) => {
        try {
          return JSON.parse(s) as Booking;
        } catch {
          return null;
        }
      })
      .filter((b): b is Booking => b !== null);
  }
  return memory.filter((b) => b.tenantId === tenantId);
}

export async function getBooking(
  tenantId: string,
  id: string,
): Promise<Booking | null> {
  const all = await listBookings(tenantId);
  return all.find((b) => b.id === id) ?? null;
}
