// BedAvailability.jsx
// -------------------
// One small box per ward showing free beds, e.g. "ICU  2/5 free".
// The bar fills up as beds are used; it turns orange when almost full
// and red when the ward is full.
// The numbers come from GET /api/beds (see App.jsx).

export default function BedAvailability({ beds }) {
  if (beds.length === 0) return null;

  return (
    <div className="beds">
      {beds.map((b) => {
        const percentUsed = b.total ? Math.round((b.used / b.total) * 100) : 100;
        // Pick a colour: red = full, orange = 80% or more used, green = fine
        const level = b.free === 0 ? "full" : percentUsed >= 80 ? "low" : "ok";

        return (
          <div key={b.ward} className={`bed-card bed-${level}`}>
            <div className="bed-top">
              <strong>{b.ward}</strong>
              <span>{b.free === 0 ? "FULL" : `${b.free}/${b.total} free`}</span>
            </div>
            <div className="bed-bar">
              <div className="bed-bar-fill" style={{ width: `${percentUsed}%` }} />
            </div>
          </div>
        );
      })}
    </div>
  );
}
