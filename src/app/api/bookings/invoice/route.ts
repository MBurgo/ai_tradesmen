import { NextRequest, NextResponse } from "next/server";
import { getActiveTenant } from "@/lib/tenants";
import {
  updateBooking,
  type Invoice,
  type InvoiceStatus,
  type LineItem,
} from "@/lib/bookings";

export const runtime = "nodejs";

const INVOICE_STATUSES: InvoiceStatus[] = ["draft", "sent", "paid"];

function sanitiseItems(raw: unknown): LineItem[] | null {
  if (!Array.isArray(raw)) return null;
  const items: LineItem[] = [];
  for (const r of raw) {
    if (typeof r !== "object" || r === null) continue;
    const o = r as Record<string, unknown>;
    const desc = String(o.desc ?? "").slice(0, 200);
    const qty = Number(o.qty);
    const unit = Number(o.unit);
    if (!desc) continue;
    items.push({
      desc,
      qty: Number.isFinite(qty) ? qty : 0,
      unit: Number.isFinite(unit) ? unit : 0,
    });
  }
  return items;
}

export async function POST(req: NextRequest) {
  const tenant = getActiveTenant();
  let body: { id?: string; items?: unknown; status?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 });
  }

  const { id } = body;
  const items = sanitiseItems(body.items);
  if (!id || !items) {
    return NextResponse.json({ error: "Invalid id or items" }, { status: 400 });
  }

  const status: InvoiceStatus = INVOICE_STATUSES.includes(
    body.status as InvoiceStatus,
  )
    ? (body.status as InvoiceStatus)
    : "draft";

  const invoice: Invoice = {
    items,
    status,
    updatedAt: new Date().toISOString(),
  };

  const updated = await updateBooking(tenant.id, id, { invoice });
  if (!updated) {
    return NextResponse.json({ error: "Job not found" }, { status: 404 });
  }
  return NextResponse.json({ ok: true });
}
