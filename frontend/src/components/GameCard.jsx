export default function GameCard({ game }) {
  if (!game) return null;

  return (
    <div className="glass-card animate-in" style={{ padding: '1.25rem', marginBottom: '1.5rem', display: 'flex', flexWrap: 'wrap', gap: '1.5rem', alignItems: 'center' }}>
      {game.HeaderImage && (
        <img
          src={game.HeaderImage}
          alt={game.Name}
          style={{ width: '100%', maxWidth: '300px', borderRadius: 'var(--radius-sm)', objectFit: 'cover', border: '1px solid var(--border-subtle)' }}
        />
      )}
      <div style={{ flex: '1 1 300px' }}>
        <h2 style={{ fontFamily: 'Space Grotesk, sans-serif', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '0.4rem', fontSize: '1.6rem' }}>
          {game.Name}
        </h2>
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '0.75rem' }}>
          <span style={{ fontSize: '0.75rem', background: 'rgba(6, 182, 212, 0.12)', color: 'var(--accent-cyan)', border: '1px solid rgba(6, 182, 212, 0.25)', padding: '2px 8px', borderRadius: '12px' }}>
            🏷️ {game.Genre || 'General'}
          </span>
          <span style={{ fontSize: '0.75rem', background: 'rgba(99, 102, 241, 0.12)', color: 'var(--accent-purple)', border: '1px solid rgba(99, 102, 241, 0.25)', padding: '2px 8px', borderRadius: '12px' }}>
            🏢 {game.Developer || 'Unknown'}
          </span>
          <span style={{ fontSize: '0.75rem', background: 'rgba(255, 255, 255, 0.05)', color: 'var(--text-secondary)', padding: '2px 8px', borderRadius: '12px' }}>
            🆔 AppID: {game.AppID}
          </span>
        </div>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem', margin: 0, lineHeight: 1.6 }}>
          {game.Description}
        </p>
      </div>
    </div>
  );
}
