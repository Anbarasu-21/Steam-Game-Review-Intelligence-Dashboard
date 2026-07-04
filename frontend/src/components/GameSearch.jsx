import { useState, useEffect } from 'react';
import { searchSteamGames, fetchSteamReviews } from '../utils/api';

export default function GameSearch({ onGameAdded, onSelectGame }) {
  const [query, setQuery] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [selectedSuggestion, setSelectedSuggestion] = useState(null);
  const [reviewCount, setReviewCount] = useState(200);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  // Fetch search suggestions as user types
  useEffect(() => {
    if (query.trim().length < 2) {
      setSuggestions([]);
      return;
    }
    const delayDebounceFn = setTimeout(() => {
      searchSteamGames(query)
        .then((res) => {
          setSuggestions(res.data);
        })
        .catch(console.error);
    }, 300);

    return () => clearTimeout(delayDebounceFn);
  }, [query]);

  const handleSelectSuggestion = (game) => {
    setSelectedSuggestion(game);
    setQuery(game.name);
    setSuggestions([]);
  };

  const handleResetSearch = () => {
    setSelectedSuggestion(null);
    setQuery('');
    setSuggestions([]);
    setResult(null);
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedSuggestion) {
      setError('Please search and select a game from the suggestions dropdown list.');
      return;
    }
    setLoading(true);
    setResult(null);
    setError('');
    try {
      const res = await fetchSteamReviews({
        appid: selectedSuggestion.appid,
        count: reviewCount,
        force_refresh: true
      });
      setResult(res.data);
      onGameAdded && onGameAdded(res.data.game);
    } catch (err) {
      const msg = err.response?.data?.error || 'Failed to analyze game. Please verify Flask backend is running.';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleViewDashboard = () => {
    if (result?.game) {
      onSelectGame(result.game);
    }
  };

  return (
    <div className="animate-in">
      <div className="section-header">
        <div className="header-accent"></div>
        Analyze Steam Game Reviews
      </div>

      <div className="form-card">
        <form onSubmit={handleSubmit} style={{ position: 'relative' }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '1.25rem' }}>
            
            {/* Search Input */}
            <div style={{ position: 'relative' }}>
              <label className="form-label-custom" htmlFor="game-search">
                🔍 Search Game Name <span style={{ color: 'var(--accent-red)' }}>*</span>
              </label>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <input
                  id="game-search"
                  type="text"
                  className="form-control-custom"
                  placeholder="e.g. Elden Ring, Portal 2, CS2..."
                  value={query}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    if (selectedSuggestion) setSelectedSuggestion(null);
                  }}
                  autoComplete="off"
                  disabled={loading}
                />
                {selectedSuggestion && (
                  <button type="button" className="btn-ghost-custom" onClick={handleResetSearch} disabled={loading}>
                    Reset
                  </button>
                )}
              </div>

              {/* Suggestions Dropdown */}
              {suggestions.length > 0 && (
                <div style={{
                  position: 'absolute',
                  top: '100%',
                  left: 0,
                  right: 0,
                  background: 'var(--bg-secondary)',
                  border: '1px solid var(--border-subtle)',
                  borderRadius: 'var(--radius-sm)',
                  zIndex: 99,
                  maxHeight: '250px',
                  overflowY: 'auto',
                  marginTop: '0.25rem',
                  boxShadow: '0 10px 30px rgba(0,0,0,0.5)'
                }}>
                  {suggestions.map((game) => (
                    <div
                      key={game.appid}
                      onClick={() => handleSelectSuggestion(game)}
                      style={{
                        padding: '0.6rem 1rem',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.75rem',
                        borderBottom: '1px solid var(--border-subtle)'
                      }}
                      className="suggestion-item"
                    >
                      {game.image && (
                        <img
                          src={game.image}
                          alt={game.name}
                          style={{ width: '40px', height: '20px', objectFit: 'cover', borderRadius: '2px' }}
                        />
                      )}
                      <div>
                        <div style={{ fontSize: '0.9rem', color: 'var(--text-primary)', fontWeight: 500 }}>{game.name}</div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>AppID: {game.appid}</div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Review Count Selector */}
            <div>
              <label className="form-label-custom" htmlFor="review-count">📥 Reviews to Fetch</label>
              <select
                id="review-count"
                className="form-control-custom"
                value={reviewCount}
                onChange={(e) => setReviewCount(Number(e.target.value))}
                disabled={loading}
              >
                <option value={100}>100 reviews (Fast)</option>
                <option value={200}>200 reviews (Balanced)</option>
                <option value={500}>500 reviews (Thorough)</option>
              </select>
            </div>
          </div>

          {/* Selected Game Confirmation */}
          {selectedSuggestion && (
            <div style={{
              marginTop: '1.25rem',
              padding: '0.85rem 1rem',
              background: 'rgba(99, 102, 241, 0.08)',
              border: '1px solid rgba(99, 102, 241, 0.25)',
              borderRadius: 'var(--radius-sm)',
              display: 'flex',
              alignItems: 'center',
              gap: '1rem'
            }}>
              {selectedSuggestion.image && (
                <img
                  src={selectedSuggestion.image}
                  alt={selectedSuggestion.name}
                  style={{ width: '60px', height: '30px', objectFit: 'cover', borderRadius: '4px' }}
                />
              )}
              <div>
                <span style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--accent-purple)', fontWeight: 600, display: 'block' }}>Ready to analyze</span>
                <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{selectedSuggestion.name}</span>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginLeft: '0.5rem' }}>(AppID: {selectedSuggestion.appid})</span>
              </div>
            </div>
          )}

          {error && (
            <div className="alert-custom alert-danger" style={{ marginTop: '1.25rem' }}>
              ⚠️ {error}
            </div>
          )}

          {result && (
            <div className="alert-custom alert-success" style={{ marginTop: '1.25rem', flexDirection: 'column', gap: '0.5rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: 600 }}>
                🎮 Game analyzed successfully!
              </div>
              <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                Analyzed <strong>{result.fetched_count}</strong> reviews for <strong>{result.game?.Name}</strong>
              </div>
              <button
                type="button"
                className="btn-primary-custom"
                style={{ alignSelf: 'flex-start', marginTop: '0.4rem', padding: '0.5rem 1.25rem', fontSize: '0.85rem' }}
                onClick={handleViewDashboard}
              >
                📊 View Dashboard →
              </button>
            </div>
          )}

          {/* Submit */}
          <div style={{ marginTop: '1.5rem', display: 'flex', gap: '1rem', alignItems: 'center' }}>
            <button
              type="submit"
              className="btn-primary-custom"
              disabled={loading || !selectedSuggestion}
              id="analyze-submit-btn"
            >
              {loading ? (
                <>
                  <span className="spinner-ring" style={{ width: 18, height: 18, borderWidth: 2 }}></span>
                  Fetching & Preprocessing...
                </>
              ) : (
                <> 🎮 Fetch & Analyze Reviews </>
              )}
            </button>
            {loading && (
              <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                Calling Steam APIs → NLP Text Preprocessing → Machine Learning Inference → Saving records...
              </span>
            )}
          </div>
        </form>
      </div>

      <style>{`
        .suggestion-item:hover {
          background: rgba(255, 255, 255, 0.05);
        }
      `}</style>
    </div>
  );
}
