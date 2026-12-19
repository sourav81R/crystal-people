/**
 * Shown while the next page in the workspace loads. It mirrors the real pages (a light hero,
 * then cards) so switching pages never flashes a dark or mismatched block.
 */
export default function Loading() {
  return (
    <div className="page-loading" aria-busy="true" aria-live="polite">
      <span className="visually-hidden">Loading…</span>
      <div className="hero skel-hero">
        <div className="skel-hero-main">
          <div className="skeleton" style={{ width: "22%" }} />
          <div className="skeleton" style={{ width: "52%", height: 26 }} />
          <div className="skeleton" style={{ width: "86%" }} />
          <div className="skeleton" style={{ width: "68%" }} />
        </div>
        <div className="skel-hero-side">
          <div className="skeleton" style={{ width: "40%" }} />
          <div className="skeleton" style={{ width: "55%", height: 30 }} />
          <div className="skeleton" style={{ width: "100%", height: 8 }} />
          <div className="skeleton" style={{ width: "100%", height: 8 }} />
        </div>
      </div>
      <div className="skel-row">
        {[[92, 76, 84, 58], [70, 88, 64]].map((widths, i) => (
          <div key={i} className="card card-pad skel-card">
            {widths.map((w) => <div key={w} className="skeleton" style={{ width: `${w}%` }} />)}
          </div>
        ))}
      </div>
    </div>
  );
}
