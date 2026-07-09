import { NextRequest, NextResponse } from "next/server";
import { getActiveTenant } from "@/lib/tenants";
import { updateBooking, JOB_STATUSES, type JobStatus } from "@/lib/bookings";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  const tenant = getActiveTenant();
  let body: { id?: string; status?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 });
  }

  const { id, status } = body;
  if (!id || !status || !JOB_STATUSES.includes(status as JobStatus)) {
    return NextResponse.json({ error: "Invalid id or status" }, { status: 400 });
  }

  const updated = await updateBooking(tenant.id, id, {
    status: status as JobStatus,
  });
  if (!updated) {
    return NextResponse.json({ error: "Job not found" }, { status: 404 });
  }
  return NextResponse.json({ ok: true, status: updated.status });
}
