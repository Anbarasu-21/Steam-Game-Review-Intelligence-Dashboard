export default function StatCard({ icon, label, value, subtitle, colorClass = 'card-purple', iconBg = 'bg-purple', valueColor }) {
  return (
    <div className={`stat-card ${colorClass} animate-in`}>
      <div className={`stat-icon ${iconBg}`}>{icon}</div>
      <div className="stat-value" style={{ color: valueColor || 'var(--text-primary)' }}>
        {value ?? '—'}
      </div>
      <div className="stat-label">{label}</div>
      {subtitle && (
        <div className="stat-change text-muted-custom">{subtitle}</div>
      )}
    </div>
  );
}
