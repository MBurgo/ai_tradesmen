import type { TenantConfig } from "@/lib/tenants/types";
import type { Booking, LineItem } from "@/lib/bookings";

export const GST_RATE = 0.1;
const DEFAULT_CALLOUT = 120;
const EMERGENCY_SURCHARGE = 110;

/**
 * Seed line items for a job the first time its invoice is opened. The tradie
 * edits these — the defaults are just a sensible, editable starting point based
 * on the matched service's "from" price.
 */
export function defaultInvoiceItems(
  t: TenantConfig,
  booking: Booking,
): LineItem[] {
  const firstWord = booking.job.toLowerCase().split(" ")[0];
  const matched = t.services.find((s) =>
    s.name.toLowerCase().includes(firstWord),
  );
  const items: LineItem[] = [
    { desc: booking.job, qty: 1, unit: matched?.fromPrice ?? DEFAULT_CALLOUT },
  ];
  if (booking.isEmergency) {
    items.push({
      desc: "After-hours / emergency call-out",
      qty: 1,
      unit: EMERGENCY_SURCHARGE,
    });
  }
  return items;
}

export function invoiceItemsFor(t: TenantConfig, booking: Booking): LineItem[] {
  return booking.invoice?.items ?? defaultInvoiceItems(t, booking);
}

export function calcTotals(items: LineItem[]) {
  const subtotal = items.reduce(
    (sum, i) => sum + (Number(i.qty) || 0) * (Number(i.unit) || 0),
    0,
  );
  const gst = Math.round(subtotal * GST_RATE * 100) / 100;
  const total = Math.round((subtotal + gst) * 100) / 100;
  return { subtotal, gst, total };
}

export function formatAUD(n: number): string {
  return (Number(n) || 0).toLocaleString("en-AU", {
    style: "currency",
    currency: "AUD",
  });
}
