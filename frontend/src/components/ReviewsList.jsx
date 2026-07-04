import { useEffect, useState, useCallback } from 'react';
import { getReviews, deleteReview } from '../utils/api';

const SENTIMENTS = ['all', 'positive', 'neutral', 'negative'];
const RECOMMENDATIONS = ['all', 'recommended', 'not_recommended'];
const MISMATCHES = ['all', 'mismatched'];

export default function ReviewsList({ selectedGame }) {
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [sentiment, setSentiment] = useState('all');
  const [votedUp, setVotedUp] = useState('all');
  const [mismatchOnly, setMismatchOnly] = useState('all');
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebounced] = useState('');
  const [deletingId, setDeletingId] = useState(null);

  const appid = selectedGame?.AppID;

  useEffect(() => {
    const t = setTimeout(() => setDebounced(search), 400);
    return () => clearTimeout(t);
  }, [search]);

  const fetchReviews = useCallback(() => {
    setLoading(true);
    const params = { limit: 200 };
    if (appid) params.appid = appid;
    if (sentiment !== 'all') params.sentiment = sentiment;
    if (votedUp !== 'all') params.voted_up = votedUp;
    if (mismatchOnly === 'mismatched') params.mismatch = 'true';
    if (debouncedSearch) params.search = debouncedSearch;

    getReviews(params)
      .then(r => setReviews(r.data))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [appid, sentiment, votedUp, mismatchOnly, debouncedSearch]);

  useEffect(() => { fetchReviews(); }, [fetchReviews]);

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this review record permanently?')) return;
    setDeletingId(id);
    try {
      await deleteReview(id);
      setReviews(rv => rv.filter(r => r.ReviewID !== id));
    } catch (e) {
      alert('Failed to delete review.');
    } finally {
      setDeletingId(null);
    }
  };

  const exportCSV = () => {
    if (!reviews.length) return;
    const headers = ['ReviewID', 'AuthorSteamID', 'ReviewText', 'PlaytimeHours', 'VotedUp', 'HelpfulVotes', 'Date', 'Sentiment', 'ConfidenceScore', 'IsMismatch'];
    const rows = reviews.map(r => [
      r.ReviewID, `"${r.SteamID || ''}"`, `"${(r.ReviewText || '').replace(/"/g, '""')}"`,
      r.PlaytimeHours, r.VotedUp ? 'Recommended' : 'Not Recommended', r.HelpfulVotes, r.Date, r.Sentiment, r.Confidence?.toFixed(3) || '', r.IsMismatch ? 'Yes' : 'No'
    ]);
    const csv = [headers, ...rows].map(r => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `steam_reviews_${selectedGame?.Name || 'all'}_${Date.now()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const sentBadge = (s) => {
    const cls = { positive: 'badge-positive', negative: 'badge-negative', neutral: 'badge-neutral' };
    const icon = { positive: '😊', negative: '😞', neutral: '😐' };
    return (
      <span className={`badge-sentiment ${cls[s] || 'badge-neutral'}`}>
        {icon[s] || '❓'} {s}
      </span>
    );
  };

  return (
    <div className="animate-in">
      {/* Header + Export */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem', marginBottom: '1.5rem' }}>
        <div className="section-header" style={{ marginBottom: 0 }}>
          <div className="header-accent"></div>
          {selectedGame ? `Game Reviews — ${selectedGame.Name}` : 'All Steam Reviews'}
          <span style={{ fontSize: '0.85rem', fontWeight: 400, color: 'var(--text-muted)', marginLeft: '0.5rem' }}>
            ({reviews.length} loaded)
          </span>
        </div>
        <button className="btn-ghost-custom" onClick={exportCSV} disabled={!reviews.length} id="export-csv-btn">
          ⬇️ Export Reviews to CSV
        </button>
      </div>

      {/* Filters bar */}
      <div className="glass-card" style={{ padding: '1.25rem', marginBottom: '1.25rem', display: 'flex', flexWrap: 'wrap', gap: '1rem', alignItems: 'center' }}>
        
        {/* Search */}
        <input
          type="text"
          className="form-control-custom"
          placeholder="🔍 Search review text..."
          value={search}
          onChange={e => setSearch(e.target.value)}
          style={{ flex: '1 1 200px', maxWidth: 280 }}
          id="review-search-input"
        />

        {/* Thumbs Up filter */}
        <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
          {RECOMMENDATIONS.map(v => (
            <button
              key={v}
              type="button"
              className={votedUp === v ? 'btn-primary-custom' : 'btn-ghost-custom'}
              onClick={() => setVotedUp(v)}
              style={{ padding: '0.4rem 0.85rem', fontSize: '0.8rem', textTransform: 'capitalize' }}
            >
              {v === 'recommended' ? '👍' : v === 'not_recommended' ? '👎' : '🌐'} {v.replace('_', ' ')}
            </button>
          ))}
        </div>

        {/* Sentiment Filter */}
        <select
          className="form-control-custom"
          value={sentiment}
          onChange={e => setSentiment(e.target.value)}
          style={{ width: 'auto', minWidth: 150 }}
          id="sentiment-filter"
        >
          <option value="all">All Sentiments</option>
          <option value="positive">😊 Positive Only</option>
          <option value="neutral">😐 Neutral Only</option>
          <option value="negative">😞 Negative Only</option>
        </select>

        {/* Mismatch Filter */}
        <select
          className="form-control-custom"
          value={mismatchOnly}
          onChange={e => setMismatchOnly(e.target.value)}
          style={{ width: 'auto', minWidth: 180 }}
          id="mismatch-filter"
        >
          <option value="all">Show All Reviews</option>
          <option value="mismatched">⚠️ Mismatches / Sarcasm Only</option>
        </select>
      </div>

      {/* Table grid */}
      <div className="glass-card" style={{ padding: '1.25rem', overflow: 'hidden' }}>
        {loading ? (
          <div className="loader-wrapper">
            <div className="spinner-ring"></div>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>Loading reviews list...</p>
          </div>
        ) : reviews.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">🔍</div>
            <h3 style={{ color: 'var(--text-secondary)', fontFamily: 'Space Grotesk, sans-serif' }}>No reviews match the filters</h3>
            <p>Try resetting search keywords or shifting filter values.</p>
          </div>
        ) : (
          <div className="reviews-table-wrapper">
            <table className="reviews-table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>Hours played</th>
                  <th>Review text</th>
                  <th>Steam vote</th>
                  <th>NLP Sentiment</th>
                  <th>ML confidence</th>
                  <th>Sarcastic</th>
                  <th>Date</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {reviews.map((rev, idx) => (
                  <tr key={rev.ReviewID}>
                    <td style={{ color: 'var(--text-muted)', fontSize: '0.78rem' }}>{idx + 1}</td>
                    <td style={{ fontWeight: 600, color: 'var(--accent-amber)', fontSize: '0.85rem' }}>
                      ⏳ {rev.PlaytimeHours} hrs
                    </td>
                    <td style={{ maxWidth: 300 }}>
                      <span style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', lineHeight: 1.55, display: 'block' }}>
                        {rev.ReviewText?.length > 130 ? rev.ReviewText.substring(0, 130) + '…' : rev.ReviewText}
                      </span>
                    </td>
                    <td>
                      <span className={rev.VotedUp ? 'text-blue' : 'text-red'} style={{ fontWeight: 600, fontSize: '0.83rem' }}>
                        {rev.VotedUp ? '👍 Recommended' : '👎 Not Rec.'}
                      </span>
                    </td>
                    <td>{rev.Sentiment ? sentBadge(rev.Sentiment) : '—'}</td>
                    <td>
                      {rev.Confidence != null ? (
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                          <div className="progress-bar-custom" style={{ width: 45 }}>
                            <div className="progress-fill" style={{
                              width: `${(rev.Confidence * 100).toFixed(0)}%`,
                              background: rev.Sentiment === 'positive' ? 'var(--accent-green)' : rev.Sentiment === 'negative' ? 'var(--accent-red)' : 'var(--accent-amber)'
                            }} />
                          </div>
                          <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', fontWeight: 500 }}>
                            {(rev.Confidence * 100).toFixed(0)}%
                          </span>
                        </div>
                      ) : '—'}
                    </td>
                    <td>
                      {rev.IsMismatch ? (
                        <span className="badge-sentiment badge-negative" style={{ fontSize: '0.65rem', padding: '2px 6px' }}>
                          ⚠️ Yes
                        </span>
                      ) : (
                        <span style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>No</span>
                      )}
                    </td>
                    <td style={{ fontSize: '0.78rem', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>{rev.Date}</td>
                    <td>
                      <button
                        className="btn-danger-custom"
                        onClick={() => handleDelete(rev.ReviewID)}
                        disabled={deletingId === rev.ReviewID}
                      >
                        {deletingId === rev.ReviewID ? '…' : '🗑 Delete'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
