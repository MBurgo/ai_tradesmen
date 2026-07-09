"use client";

import { useMemo, useState } from "react";
import { calcTotals, formatAUD } from "@/lib/invoice";
import type { InvoiceStatus, LineItem } from "@/lib/bookings";

interface EditRow {
  desc: string;
  qty: string;
  unit: string;
}

const INVOICE_STATUS_LABELS: Record<InvoiceStatus, string> = {
  draft: "Draft",
  sent: "Sent",
  paid: "Paid",
};

export default function InvoiceEditor({
  bookingId,
  invoiceNo,
  initialItems,
  initialStatus,
}: {
  bookingId: string;
  invoiceNo: string;
  initialItems: LineItem[];
  initialStatus: InvoiceStatus;
}) {
  const [rows, setRows] = useState<EditRow[]>(
    initialItems.map((i) => ({
      desc: i.desc,
      qty: String(i.qty),
      unit: String(i.unit),
    })),
  );
  const [status, setStatus] = useState<InvoiceStatus>(initialStatus);
  const [saving, setSaving] = useState(false);
  const [savedAt, setSavedAt] = useState<string | null>(null);

  const totals = useMemo(
    () =>
      calcTotals(
        rows.map((r) => ({
          desc: r.desc,
          qty: Number(r.qty),
          unit: Number(r.unit),
        })),
      ),
    [rows],
  );

  function update(idx: number, field: keyof EditRow, value: string) {
    setRows((rs) => rs.map((r, i) => (i === idx ? { ...r, [field]: value } : r)));
    setSavedAt(null);
  }
  function addRow() {
    setRows((rs) => [...rs, { desc: "", qty: "1", unit: "0" }]);
    setSavedAt(null);
  }
  function removeRow(idx: number) {
    setRows((rs) => rs.filter((_, i) => i !== idx));
    setSavedAt(null);
  }

  async function save() {
    setSaving(true);
    try {
      const items: LineItem[] = rows
        .filter((r) => r.desc.trim())
        .map((r) => ({
          desc: r.desc.trim(),
          qty: Number(r.qty) || 0,
          unit: Number(r.unit) || 0,
        }));
      const res = await fetch("/api/bookings/invoice", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ id: bookingId, items, status }),
      });
      if (!res.ok) throw new Error("save failed");
      setSavedAt(new Date().toLocaleTimeString("en-AU", { timeStyle: "short" }));
    } catch {
      setSavedAt("error");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="inv-editor">
      <div className="inv-status-row no-print">
        <label>
          Invoice status:{" "}
          <select
            className={`inv-status-select is-${status}`}
            value={status}
            onChange={(e) => {
              setStatus(e.target.value as InvoiceStatus);
              setSavedAt(null);
            }}
          >
            {(["draft", "sent", "paid"] as InvoiceStatus[]).map((s) => (
              <option key={s} value={s}>
                {INVOICE_STATUS_LABELS[s]}
              </option>
            ))}
          </select>
        </label>
        <span className={`inv-stamp print-only is-${status}`}>
          {INVOICE_STATUS_LABELS[status]}
        </span>
      </div>

      <table className="inv-lines">
        <thead>
          <tr>
            <th>Description</th>
            <th className="num">Qty</th>
            <th className="num">Unit (ex GST)</th>
            <th className="num">Amount</th>
            <th className="act no-print" aria-label="actions"></th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r, idx) => (
            <tr key={idx}>
              <td>
                <input
                  className="inv-input"
                  value={r.desc}
                  placeholder="Description of work…"
                  onChange={(e) => update(idx, "desc", e.target.value)}
                />
              </td>
              <td className="num">
                <input
                  className="inv-input num"
                  type="number"
                  min="0"
                  step="0.5"
                  value={r.qty}
                  onChange={(e) => update(idx, "qty", e.target.value)}
                />
              </td>
              <td className="num">
                <input
                  className="inv-input num"
                  type="number"
                  min="0"
                  step="0.01"
                  value={r.unit}
                  onChange={(e) => update(idx, "unit", e.target.value)}
                />
              </td>
              <td className="num">
                {formatAUD((Number(r.qty) || 0) * (Number(r.unit) || 0))}
              </td>
              <td className="act no-print">
                <button
                  className="row-del"
                  onClick={() => removeRow(idx)}
                  aria-label="Remove line"
                  title="Remove line"
                >
                  ×
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <button className="add-line no-print" onClick={addRow}>
        + Add line
      </button>

      <div className="inv-totals">
        <div className="inv-totals-inner">
          <div>
            <span>Subtotal</span>
            <span>{formatAUD(totals.subtotal)}</span>
          </div>
          <div>
            <span>GST (10%)</span>
            <span>{formatAUD(totals.gst)}</span>
          </div>
          <div className="inv-grand">
            <span>Total due</span>
            <span>{formatAUD(totals.total)}</span>
          </div>
        </div>
      </div>

      <div className="inv-savebar no-print">
        <button className="print-btn" onClick={save} disabled={saving}>
          {saving ? "Saving…" : "💾 Save invoice"}
        </button>
        {savedAt === "error" ? (
          <span className="inv-saved err">Couldn&apos;t save — try again</span>
        ) : savedAt ? (
          <span className="inv-saved">Saved ✓ at {savedAt}</span>
        ) : (
          <span className="inv-hint">Edit any line, then save. Ref {invoiceNo}</span>
        )}
      </div>
    </div>
  );
}
