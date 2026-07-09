import Link from "next/link";
import { getActiveTenant } from "@/lib/tenants";
import { getBooking } from "@/lib/bookings";
import PrintButton from "@/components/PrintButton";

export const dynamic = "force-dynamic";

const GST_RATE = 0.1;
const DEFAULT_CALLOUT = 120;
const EMERGENCY_SURCHARGE = 110;

interface LineItem {
  desc: string;
  qty: number;
  unit: number;
}

export default async function InvoicePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const t = getActiveTenant();
  const booking = await getBooking(t.id, id);

  if (!booking) {
    return (
      <div className="inv-missing">
        <p>That job couldn&apos;t be found.</p>
        <Link href="/dashboard">← Back to Job Inbox</Link>
      </div>
    );
  }

  // Build indicative line items from the captured job.
  const matched = t.services.find((s) =>
    s.name.toLowerCase().includes(booking.job.toLowerCase().split(" ")[0]),
  );
  const items: LineItem[] = [
    {
      desc: booking.job,
      qty: 1,
      unit: matched?.fromPrice ?? DEFAULT_CALLOUT,
    },
  ];
  if (booking.isEmergency) {
    items.push({
      desc: "After-hours / emergency call-out",
      qty: 1,
      unit: EMERGENCY_SURCHARGE,
    });
  }

  const subtotal = items.reduce((sum, i) => sum + i.qty * i.unit, 0);
  const gst = Math.round(subtotal * GST_RATE * 100) / 100;
  const total = subtotal + gst;
  const fmt = (n: number) =>
    n.toLocaleString("en-AU", { style: "currency", currency: "AUD" });

  const issued = new Date(booking.createdAt);
  const due = new Date(issued.getTime() + 14 * 86400000);
  const dateFmt = (d: Date) =>
    d.toLocaleDateString("en-AU", { day: "numeric", month: "long", year: "numeric" });

  return (
    <div className="inv-wrap">
      <div className="inv-toolbar">
        <Link href="/dashboard" className="inv-back">
          ← Job Inbox
        </Link>
        <PrintButton />
      </div>

      <div className="inv-sheet">
        <div className="inv-head">
          <div>
            <div className="inv-logo">
              <span className="inv-mark">{t.theme.mark}</span>
              {t.business.name}
            </div>
            <div className="inv-biz">
              ABN {t.business.abn}
              <br />
              {t.business.licenceNo}
              <br />
              {t.business.baseSuburb}, {t.business.state}
              <br />
              {t.business.phone} · {t.business.email}
            </div>
          </div>
          <div className="inv-title-block">
            <h1>TAX INVOICE</h1>
            <table className="inv-refs">
              <tbody>
                <tr>
                  <td>Invoice #</td>
                  <td>INV-{booking.id}</td>
                </tr>
                <tr>
                  <td>Issued</td>
                  <td>{dateFmt(issued)}</td>
                </tr>
                <tr>
                  <td>Due</td>
                  <td>{dateFmt(due)}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <div className="inv-billto">
          <div className="inv-label">Bill to</div>
          <div className="inv-customer">
            {booking.name || "Customer"}
            {booking.phone && <div>{booking.phone}</div>}
            {booking.suburb && (
              <div>
                {booking.suburb}, {t.business.state}
              </div>
            )}
          </div>
        </div>

        <table className="inv-lines">
          <thead>
            <tr>
              <th>Description</th>
              <th className="num">Qty</th>
              <th className="num">Unit (ex GST)</th>
              <th className="num">Amount</th>
            </tr>
          </thead>
          <tbody>
            {items.map((i, idx) => (
              <tr key={idx}>
                <td>{i.desc}</td>
                <td className="num">{i.qty}</td>
                <td className="num">{fmt(i.unit)}</td>
                <td className="num">{fmt(i.qty * i.unit)}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="inv-totals">
          <div className="inv-totals-inner">
            <div>
              <span>Subtotal</span>
              <span>{fmt(subtotal)}</span>
            </div>
            <div>
              <span>GST (10%)</span>
              <span>{fmt(gst)}</span>
            </div>
            <div className="inv-grand">
              <span>Total due</span>
              <span>{fmt(total)}</span>
            </div>
          </div>
        </div>

        <div className="inv-pay">
          <div className="inv-label">Payment</div>
          <p>
            PayID: {t.business.email} &nbsp;·&nbsp; or bank transfer (BSB / Acct
            supplied on request). Please quote invoice number INV-{booking.id}.
          </p>
          <p className="inv-note">
            Prototype invoice — pricing is indicative (based on &ldquo;from&rdquo;
            rates) until the job is assessed on site.
          </p>
        </div>
      </div>
    </div>
  );
}
