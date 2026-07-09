import { getActiveTenant } from "@/lib/tenants";
import EnquiryWidget from "@/components/EnquiryWidget";

export default function Home() {
  const t = getActiveTenant();
  const telHref = `tel:${t.business.phone.replace(/\s/g, "")}`;

  const greeting = `G'day! You've reached ${t.business.name} 👋 ${t.business.ownerName} might be on the tools, but I can help right now — what do you need a hand with?`;
  const quickReplies = ["I've got a leak", "Need a quote", "Is it an emergency?", "Do you cover my area?"];

  return (
    <>
      {/* Header */}
      <header className="site-header">
        <div className="container">
          <div className="brand-lockup">
            <div className="brand-mark">{t.theme.mark}</div>
            {t.business.name}
          </div>
          <a className="header-call" href={telHref}>
            📞 {t.business.phone}
          </a>
        </div>
      </header>

      {/* Hero */}
      <div className="hero">
        <div className="container">
          <span className="hero-badge">
            ⭐ {t.business.state} licensed · {t.business.yearsExperience} years local
          </span>
          <h1>{t.business.tagline}</h1>
          <p className="sub">
            Blocked drain, burst pipe or a job that just needs doing properly —
            {" "}
            {t.business.ownerName} and the team have {t.business.baseSuburb} sorted.
            Book online in under a minute, day or night.
          </p>
          <div className="hero-cta">
            <a className="btn btn-accent" href="#quote">
              Get a fast quote
            </a>
            <a className="btn btn-ghost" href={telHref}>
              📞 Call {t.business.phone}
            </a>
          </div>
          <div className="hero-trust">
            <span>✅ Licensed &amp; insured</span>
            {t.hours.emergency24_7 && <span>🚨 24/7 emergencies</span>}
            <span>💬 Upfront pricing</span>
            <span>🛠️ {t.trust.guarantee}</span>
          </div>
        </div>
      </div>

      {/* Trust bar */}
      <div className="trustbar">
        <div className="container">
          <div>
            ⭐ <b>5.0</b> from {t.reviews.length * 40}+ local reviews
          </div>
          <div>
            🪪 <b>{t.business.licenceNo}</b>
          </div>
          {t.trust.memberships.map((m) => (
            <div key={m}>
              🏅 <b>{m}</b>
            </div>
          ))}
        </div>
      </div>

      {/* Services */}
      <section className="block" id="services">
        <div className="container">
          <div className="section-head">
            <div className="eyebrow">What we do</div>
            <h2>Plumbing done fast &amp; tidy</h2>
            <p>Upfront pricing, licensed workmanship, and we clean up after ourselves.</p>
          </div>
          <div className="service-grid">
            {t.services.map((s) => (
              <div className="service-card" key={s.name}>
                <div className="service-icon">{s.icon}</div>
                <h3>{s.name}</h3>
                <p>{s.description}</p>
                {s.fromPrice && <div className="service-price">From ${s.fromPrice}</div>}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Service area */}
      <section className="block area" id="area">
        <div className="container">
          <div className="section-head">
            <div className="eyebrow">Where we work</div>
            <h2>Covering {t.business.baseSuburb} &amp; the inner east</h2>
            <p>Within about {t.serviceArea.radiusKm}km of {t.business.baseSuburb}. Not sure? Just ask in the chat.</p>
          </div>
          <div className="suburb-tags">
            {t.serviceArea.suburbs.map((s) => (
              <span className="suburb-tag" key={s}>
                📍 {s}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* Reviews */}
      <section className="block" id="reviews">
        <div className="container">
          <div className="section-head">
            <div className="eyebrow">Don&apos;t take our word for it</div>
            <h2>Locals love the service</h2>
          </div>
          <div className="review-grid">
            {t.reviews.map((r) => (
              <div className="review-card" key={r.author}>
                <div className="stars">{"★".repeat(r.rating)}</div>
                <p>&ldquo;{r.text}&rdquo;</p>
                <div className="review-who">
                  {r.author} <span>· {r.suburb}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA band */}
      <section id="quote">
        <div className="container">
          <div className="cta-band">
            <h2>Need a plumber? Let&apos;s get you booked in.</h2>
            <p>
              Tell us what&apos;s going on and we&apos;ll confirm a time — usually within minutes.
              Tap the chat, bottom-right. 👉
            </p>
            <a className="btn btn-accent" href={telHref}>
              📞 Or call {t.business.phone}
            </a>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="site-footer">
        <div className="container">
          <div>
            <strong>{t.business.name}</strong> · ABN {t.business.abn} · {t.business.licenceNo}
          </div>
          <div>
            {t.business.baseSuburb}, {t.business.state} · {t.business.phone} · {t.business.email}
          </div>
          <div style={{ width: "100%", marginTop: 10, opacity: 0.75 }}>
            <a href="/dashboard">Owner login → Job Inbox</a>
          </div>
        </div>
      </footer>

      {/* Sticky mobile call bar */}
      <div className="mobile-callbar">
        <a className="btn btn-accent" href={telHref}>
          📞 Call now
        </a>
        <a className="btn" href="#quote" style={{ background: "var(--brand)", color: "#fff" }}>
          💬 Get a quote
        </a>
      </div>

      {/* AI front desk */}
      <EnquiryWidget
        businessName={t.business.name}
        ownerName={t.business.ownerName}
        phone={t.business.phone}
        mark={t.theme.mark}
        greeting={greeting}
        quickReplies={quickReplies}
      />
    </>
  );
}
