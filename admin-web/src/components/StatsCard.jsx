export default function StatsCard({ label, value, hint }) {
  return (
    <div className="stats-card">
      <span>{label}</span>
      <strong>{value ?? 0}</strong>
      {hint ? <small>{hint}</small> : null}
    </div>
  );
}
