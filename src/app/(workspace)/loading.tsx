export default function Loading() {
  return (
    <div aria-busy="true" aria-live="polite" style={{ display: "grid", gap: 18 }}>
      <span className="visually-hidden">Loading…</span>
      <div className="card" style={{ height: 180, borderRadius: 22, background: "var(--ink-900)", opacity: 0.9 }} />
      <div className="kpis" style={{ marginTop: 0 }}>
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="card kpi" style={{ height: 120 }}>
            <div className="skeleton" style={{ width: "50%" }} />
            <div className="skeleton" style={{ width: "35%", height: 26 }} />
          </div>
        ))}
      </div>
      <div className="card card-pad" style={{ display: "grid", gap: 14 }}>
        {[90, 75, 82, 60].map((w) => <div key={w} className="skeleton" style={{ width: `${w}%` }} />)}
      </div>
    </div>
  );
}
