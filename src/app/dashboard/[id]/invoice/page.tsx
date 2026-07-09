import Link from "next/link";
import { getActiveTenant } from "@/lib/tenants";
import { getBooking } from "@/lib/bookings";
import { invoiceItemsFor } from "@/lib/invoice";
import PrintButton from "@/components/PrintButton";
import InvoiceEditor from "@/components/InvoiceEditor";

export const dynamic = "force-dynamic";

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

  const items = invoiceItemsFor(t, booking);
  const invoiceStatus = booking.invoice?.status ?? "draft";
  const invoiceNo = `INV-${booking.id}`;

  const issued = new Date(booking.createdAt);
  const due = new Date(issued.getTime() + 14 * 86400000);
  const dateFmt = (d: Date) =>
    d.toLocaleDateString("en-AU", { day: "numeric", month: "long", year: "numeric" });

  return (
    <div className="inv-wrap">
      <div className="inv-toolbar no-print">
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
                  <td>{invoiceNo}</td>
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

        <InvoiceEditor
          bookingId={booking.id}
          invoiceNo={invoiceNo}
          initialItems={items}
          initialStatus={invoiceStatus}
        />

        <div className="inv-pay">
          <div className="inv-label">Payment</div>
          <p>
            PayID: {t.business.email} &nbsp;·&nbsp; or bank transfer (BSB / Acct
            supplied on request). Please quote invoice number {invoiceNo}.
          </p>
          <p className="inv-note no-print">
            Tip: edit any line above (description, qty, price), then Save. GST
            recalculates automatically. Use Print / Save as PDF to send it.
          </p>
        </div>
      </div>
    </div>
  );
}
