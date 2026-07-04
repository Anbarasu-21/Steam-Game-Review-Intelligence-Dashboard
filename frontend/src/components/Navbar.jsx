export default function Navbar({ selectedGame, onClearGame }) {
  return (
    <nav className="navbar-custom">
      <div style={{ maxWidth: '1400px', margin: '0 auto', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.75rem' }}>
        {/* Brand */}
        <a href="#" className="navbar-brand-custom">
          <span>🎮</span>
          Steam Sentiment Dashboard
          <span className="nav-badge">Steam API</span>
        </a>

        {/* Center: Selected Game */}
        {selectedGame && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <span style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>Selected Game:</span>
            <div className="product-pill" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <span>🎯</span>
              <strong>{selectedGame.Name}</strong>
              <button
                onClick={onClearGame}
                style={{ background: 'none', border: 'none', color: 'var(--accent-purple)', cursor: 'pointer', padding: 0, lineHeight: 1, fontSize: '1rem', marginLeft: '4px' }}
                title="View all games"
              >×</button>
            </div>
          </div>
        )}

        {/* Right: status dot */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
          <span style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--accent-green)', display: 'inline-block', boxShadow: 'var(--glow-green)', animation: 'pulse 2s ease-in-out infinite' }}></span>
          NLP Inference Active
        </div>
      </div>

      <style>{`
        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.5; }
        }
      `}</style>
    </nav>
  );
}
