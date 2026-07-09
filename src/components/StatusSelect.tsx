"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { JOB_STATUSES, STATUS_LABELS, type JobStatus } from "@/lib/jobStatus";

export default function StatusSelect({
  id,
  status,
}: {
  id: string;
  status: JobStatus;
}) {
  const [value, setValue] = useState<JobStatus>(status);
  const [saving, setSaving] = useState(false);
  const router = useRouter();

  async function change(next: JobStatus) {
    const prev = value;
    setValue(next);
    setSaving(true);
    try {
      const res = await fetch("/api/bookings/status", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ id, status: next }),
      });
      if (!res.ok) throw new Error("save failed");
      router.refresh();
    } catch {
      setValue(prev); // revert on failure
    } finally {
      setSaving(false);
    }
  }

  return (
    <select
      className={`status-select st-${value}`}
      value={value}
      disabled={saving}
      onChange={(e) => change(e.target.value as JobStatus)}
      aria-label="Job status"
    >
      {JOB_STATUSES.map((s) => (
        <option key={s} value={s}>
          {STATUS_LABELS[s]}
        </option>
      ))}
    </select>
  );
}
