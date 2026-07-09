/**
 * Booking store — the "tradie's side" of the loop.
 *
 * Jobs are stored in a Redis hash (Vercel KV / Upstash) keyed by id so they can
 * be updated in place — status changes and edited invoices. Falls back to an
 * in-memory store for local dev so nothing breaks without a database.
 */

export { JOB_STATUSES, STATUS_LABELS } from "./jobStatus";
export type { JobStatus } from "./jobStatus";
import type { JobStatus } from "./jobStatus";

export interface LineItem {
  desc: string;
  qty: number;
  unit: number; // ex-GST, AUD
}

export type InvoiceStatus = "draft" | "sent" | "paid";

export interface Invoice {
  items: LineItem[];
  status: InvoiceStatus;
  updatedAt: string; // ISO
}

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
  status: JobStatus;
  source: "ai-live" | "ai-demo";
  /** Present once the tradie has opened/edited the invoice for this job. */
  invoice?: Invoice;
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

// Hash key per tenant (new namespace — avoids the old list-based key).
function key(tenantId: string) {
  return `jobs:${tenantId}`;
}

function parse(s: string): Booking | null {
  try {
    return JSON.parse(s) as Booking;
  } catch {
    return null;
  }
}

export function newBookingId(): string {
  return (
    Date.now().toString(36) + Math.random().toString(36).slice(2, 7)
  ).toUpperCase();
}

export async function saveBooking(b: Booking): Promise<void> {
  if (hasPersistentStore) {
    await redis(["HSET", key(b.tenantId), b.id, JSON.stringify(b)]);
    return;
  }
  memory.unshift(b);
}

export async function listBookings(tenantId: string): Promise<Booking[]> {
  if (hasPersistentStore) {
    // Upstash REST returns HGETALL as a flat [field, value, field, value, ...].
    const flat = (await redis(["HGETALL", key(tenantId)])) as string[] | null;
    if (!flat || flat.length === 0) return [];
    const out: Booking[] = [];
    for (let i = 1; i < flat.length; i += 2) {
      const b = parse(flat[i]);
      if (b) out.push(b);
    }
    return out.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }
  return memory.filter((b) => b.tenantId === tenantId);
}

export async function getBooking(
  tenantId: string,
  id: string,
): Promise<Booking | null> {
  if (hasPersistentStore) {
    const raw = (await redis(["HGET", key(tenantId), id])) as string | null;
    return raw ? parse(raw) : null;
  }
  return memory.find((b) => b.tenantId === tenantId && b.id === id) ?? null;
}

export async function updateBooking(
  tenantId: string,
  id: string,
  patch: Partial<Booking>,
): Promise<Booking | null> {
  const existing = await getBooking(tenantId, id);
  if (!existing) return null;
  const updated: Booking = { ...existing, ...patch, id, tenantId };
  if (hasPersistentStore) {
    await redis(["HSET", key(tenantId), id, JSON.stringify(updated)]);
  } else {
    const idx = memory.findIndex((b) => b.tenantId === tenantId && b.id === id);
    if (idx >= 0) memory[idx] = updated;
  }
  return updated;
}
