import { useEffect, useState } from 'react';
import { getGames, deleteGame } from '../utils/api';

export default function GameSelector({ selectedGame, onSelectGame }) {
  const [games, setGames] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadGames = () => {
    setLoading(true);
    getGames()
      .then(r => setGames(r.data))
      .catch(console.error)
      .finally(() => setLoading(false));
  };

  useEffect(() => { loadGames(); }, []);

  const handleDelete = async (e, appid, name) => {
    e.stopPropagation();
    if (!window.confirm(`Delete "${name}" and all of its reviews permanently?`)) return;
    await deleteGame(appid).catch(console.error);
    loadGames();
    if (selectedGame?.AppID === appid) onSelectGame(null);
  };

  if (loading) return null;
  if (!games.length) return null;

  return (
    <div className="glass-card animate-in" style={{ padding: '1.25rem', marginBottom: '1.5rem' }}>
      <div style={{ fontFamily: 'Space Grotesk, sans-serif', fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '0.85rem' }}>
        🎮 Analyzed Steam Games
      </div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
        <button
          className={!selectedGame ? 'btn-primary-custom' : 'btn-ghost-custom'}
          onClick={() => onSelectGame(null)}
          style={{ padding: '0.4rem 1rem', fontSize: '0.82rem' }}
        >
          🌐 All Games (Global)
        </button>
        {games.map(g => (
          <div key={g.AppID} style={{ display: 'flex', alignItems: 'center', gap: 0 }}>
            <button
              className={selectedGame?.AppID === g.AppID ? 'btn-primary-custom' : 'btn-ghost-custom'}
              onClick={() => onSelectGame(g)}
              style={{ padding: '0.4rem 0.9rem', fontSize: '0.82rem', borderRadius: '8px 0 0 8px' }}
            >
              {g.Name.length > 25 ? g.Name.substring(0, 25) + '…' : g.Name}
            </button>
            <button
              onClick={(e) => handleDelete(e, g.AppID, g.Name)}
              className="btn-danger-custom"
              style={{ borderRadius: '0 8px 8px 0', borderLeft: 'none', height: '100%', padding: '0.4rem 0.5rem' }}
              title="Delete game data"
            >
              🗑
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
