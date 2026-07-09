import Link from "next/link";
import { getActiveTenant } from "@/lib/tenants";
import { listBookings, hasPersistentStore } from "@/lib/bookings";
import StatusSelect from "@/components/StatusSelect";

// Always render fresh — this is a live inbox, not a cached page.
export const dynamic = "force-dynamic";

export default async function Dashboard() {
  const t = getActiveTenant();
  const bookings = await listBookings(t.id);

  const today = new Date().toDateString();
  const stats = {
    total: bookings.length,
    emergencies: bookings.filter((b) => b.isEmergency).length,
    today: bookings.filter((b) => new Date(b.createdAt).toDateString() === today)
      .length,
  };

  return (
    <div className="dash">
      <header className="dash-head">
        <div className="dash-head-inner">
          <div>
            <div className="dash-kicker">Job Inbox</div>
            <h1>{t.business.name}</h1>
          </div>
          <Link href="/" className="dash-back">
            ← View public site
          </Link>
        </div>
      </header>

      <main className="dash-main">
        {!hasPersistentStore && (
          <div className="dash-warn">
            ⚠️ <strong>No database connected</strong> — jobs are held in memory
            and will reset on redeploy or a cold start. Add a free Vercel KV /
            Upstash store to keep them permanently.
          </div>
        )}

        <div className="dash-stats">
          <div className="stat">
            <div className="stat-num">{stats.total}</div>
            <div className="stat-label">Jobs captured</div>
          </div>
          <div className="stat">
            <div className="stat-num">{stats.today}</div>
            <div className="stat-label">Today</div>
          </div>
          <div className="stat">
            <div className="stat-num" style={{ color: "#d13b3b" }}>
              {stats.emergencies}
            </div>
            <div className="stat-label">Emergencies</div>
          </div>
        </div>

        {bookings.length === 0 ? (
          <div className="dash-empty">
            <div style={{ fontSize: 40 }}>📥</div>
            <h3>No jobs yet</h3>
            <p>
              Head to the{" "}
              <Link href="/" style={{ color: "var(--brand)", fontWeight: 700 }}>
                public site
              </Link>
              , open the chat, and book a job. It&apos;ll appear here instantly —
              this is what the tradie sees.
            </p>
          </div>
        ) : (
          <div className="job-list">
            {bookings.map((b) => (
              <div className={`job-card ${b.isEmergency ? "urgent" : ""}`} key={b.id}>
                <div className="job-top">
                  <div className="job-title">{b.job}</div>
                  <div className="job-top-right">
                    {b.isEmergency && (
                      <span className="pill pill-urgent">🚨 Emergency</span>
                    )}
                    <StatusSelect id={b.id} status={b.status} />
                  </div>
                </div>
                <div className="job-meta">
                  {b.name && <span>👤 {b.name}</span>}
                  {b.phone && (
                    <span>
                      📞 <a href={`tel:${b.phone.replace(/\s/g, "")}`}>{b.phone}</a>
                    </span>
                  )}
                  {b.suburb && (
                    <span>
                      📍 {b.suburb}
                      {b.inServiceArea === false && (
                        <em className="outside"> (outside area)</em>
                      )}
                    </span>
                  )}
                  {b.preferredTime && <span>🕑 {b.preferredTime}</span>}
                </div>
                <div className="job-foot">
                  <span className="job-time">
                    {new Date(b.createdAt).toLocaleString("en-AU", {
                      dateStyle: "medium",
                      timeStyle: "short",
                    })}
                    {" · "}
                    {b.source === "ai-live" ? "AI front desk" : "AI (demo)"}
                  </span>
                  <span className="job-foot-right">
                    {b.invoice && (
                      <span className={`inv-tag is-${b.invoice.status}`}>
                        Invoice: {b.invoice.status}
                      </span>
                    )}
                    <Link className="btn-invoice" href={`/dashboard/${b.id}/invoice`}>
                      🧾 {b.invoice ? "Edit invoice" : "Create tax invoice"}
                    </Link>
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
