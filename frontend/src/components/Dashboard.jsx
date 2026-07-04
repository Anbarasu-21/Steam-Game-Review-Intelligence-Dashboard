import { useEffect, useState } from 'react';
import { getDashboard, getReviews } from '../utils/api';
import StatCard from './StatCard';
import GameCard from './GameCard';

export default function Dashboard({ selectedGame }) {
  const [stats, setStats] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);

  const appid = selectedGame?.AppID;

  useEffect(() => {
    setLoading(true);
    const params = appid ? { appid: appid } : {};
    Promise.all([
      getDashboard(params),
      getReviews({ ...params, limit: 5 })
    ])
      .then(([dashRes, revRes]) => {
        setStats(dashRes.data);
        setReviews(revRes.data);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [appid]);

  const sentBadge = (s) => {
    const map = { positive: 'badge-positive', negative: 'badge-negative', neutral: 'badge-neutral' };
    const icon = { positive: '😊', negative: '😞', neutral: '😐' };
    return (
      <span className={`badge-sentiment ${map[s] || 'badge-neutral'}`}>
        {icon[s] || '❓'} {s}
      </span>
    );
  };

  if (loading) {
    return (
      <div className="loader-wrapper animate-in">
        <div className="spinner-ring"></div>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>Loading dashboard stats...</p>
      </div>
    );
  }

  const noData = !stats || stats.total_reviews === 0;

  return (
    <div className="animate-in">
      {selectedGame && <GameCard game={selectedGame} />}

      <div className="section-header">
        <div className="header-accent"></div>
        {selectedGame ? `${selectedGame.Name} — Sentiment Analytics` : 'Global Steam Analytics'}
      </div>

      {noData ? (
        <div className="empty-state glass-card">
          <div className="empty-state-icon">🎮</div>
          <h3 style={{ color: 'var(--text-secondary)', fontFamily: 'Space Grotesk, sans-serif' }}>No data collected</h3>
          <p>Go to the <strong>Scraper</strong> tab to search for a Steam game and analyze its reviews.</p>
        </div>
      ) : (
        <>
          {/* KPI Dashboard Grid */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem', marginBottom: '2rem' }}>
            <StatCard icon="📋" label="Reviews Analyzed" value={stats.total_reviews.toLocaleString()} colorClass="card-purple" iconBg="bg-purple" />
            <StatCard icon="👍" label="Steam Recommended" value={`${stats.recommended_pct}%`} subtitle={`${stats.recommended_count} thumbs up`} colorClass="card-blue" iconBg="bg-blue" valueColor="var(--accent-blue)" />
            <StatCard icon="😊" label="ML Sentiment Pos %" value={`${stats.positive_pct}%`} subtitle={`${stats.positive_count} positive`} colorClass="card-green" iconBg="bg-green" valueColor="var(--accent-green)" />
            <StatCard icon="😞" label="ML Sentiment Neg %" value={`${stats.negative_pct}%`} subtitle={`${stats.negative_count} negative`} colorClass="card-red" iconBg="bg-red" valueColor="var(--accent-red)" />
            <StatCard icon="⏳" label="Avg Reviewer Playtime" value={`${stats.average_playtime} hrs`} subtitle="time spent in-game" colorClass="card-amber" iconBg="bg-amber" valueColor="var(--accent-amber)" />
            <StatCard 
              icon="⚠️" 
              label="Sarcastic / Mismatches" 
              value={stats.mismatch_count} 
              subtitle="thumbs-up but negative text" 
              colorClass="card-cyan" 
              iconBg="bg-cyan" 
              valueColor={stats.mismatch_count > 0 ? 'var(--accent-red)' : 'var(--text-muted)'} 
            />
          </div>

          {/* Sentiment vs Steam Rating Progress bars */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: '1.25rem', marginBottom: '2rem' }}>
            
            {/* Sentiment Breakdown */}
            <div className="glass-card" style={{ padding: '1.5rem' }}>
              <h3 style={{ fontFamily: 'Space Grotesk, sans-serif', fontSize: '1rem', marginBottom: '1.25rem', color: 'var(--text-primary)' }}>
                📊 NLP Sentiment Breakdown
              </h3>
              {[
                { label: 'Positive (ML Predicted)', pct: stats.positive_pct, color: 'var(--accent-green)' },
                { label: 'Neutral (ML Predicted)', pct: stats.neutral_pct, color: 'var(--accent-amber)' },
                { label: 'Negative (ML Predicted)', pct: stats.negative_pct, color: 'var(--accent-red)' },
              ].map(({ label, pct, color }) => (
                <div key={label} style={{ marginBottom: '1rem' }}>
                  <div style={{ display: 'flex', justify_content: 'space-between', marginBottom: '0.35rem' }}>
                    <span style={{ fontSize: '0.83rem', color: 'var(--text-secondary)' }}>{label}</span>
                    <span style={{ fontSize: '0.83rem', fontWeight: 600, color }}>{pct}%</span>
                  </div>
                  <div className="progress-bar-custom">
                    <div className="progress-fill" style={{ width: `${pct}%`, background: color }}></div>
                  </div>
                </div>
              ))}
            </div>

            {/* Steam Direct Recommendation */}
            <div className="glass-card" style={{ padding: '1.5rem' }}>
              <h3 style={{ fontFamily: 'Space Grotesk, sans-serif', fontSize: '1rem', marginBottom: '1.25rem', color: 'var(--text-primary)' }}>
                👍 Steam User Recommendations (Thumbs Up vs Thumbs Down)
              </h3>
              {[
                { label: 'Recommended (Thumbs Up)', pct: stats.recommended_pct, color: 'var(--accent-blue)' },
                { label: 'Not Recommended (Thumbs Down)', pct: round_percent(100 - stats.recommended_pct), color: 'var(--accent-red)' },
              ].map(({ label, pct, color }) => (
                <div key={label} style={{ marginBottom: '1.25rem' }}>
                  <div style={{ display: 'flex', justify_content: 'space-between', marginBottom: '0.35rem' }}>
                    <span style={{ fontSize: '0.83rem', color: 'var(--text-secondary)' }}>{label}</span>
                    <span style={{ fontSize: '0.83rem', fontWeight: 600, color }}>{pct}%</span>
                  </div>
                  <div className="progress-bar-custom">
                    <div className="progress-fill" style={{ width: `${pct}%`, background: color }}></div>
                  </div>
                </div>
              ))}
            </div>

          </div>

          {/* Recent Reviews Summary */}
          {reviews.length > 0 && (
            <div className="glass-card" style={{ padding: '1.5rem' }}>
              <h3 style={{ fontFamily: 'Space Grotesk, sans-serif', fontSize: '1rem', marginBottom: '1.25rem', color: 'var(--text-primary)' }}>
                🕐 Latest Reviewed Opinions
              </h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                {reviews.map(rev => (
                  <div key={rev.ReviewID} style={{
                    padding: '1rem 1.25rem',
                    background: 'rgba(255,255,255,0.03)',
                    borderRadius: 'var(--radius-md)',
                    border: '1px solid var(--border-subtle)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.4rem'
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                        <span style={{ fontWeight: 600, fontSize: '0.875rem' }}>Reviewer Playtime: {rev.PlaytimeHours} hrs</span>
                        <span className={rev.VotedUp ? 'text-blue' : 'text-red'} style={{ fontSize: '0.8rem', fontWeight: 600 }}>
                          {rev.VotedUp ? '👍 Recommended' : '👎 Not Recommended'}
                        </span>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        {rev.Sentiment && sentBadge(rev.Sentiment)}
                        {rev.IsMismatch && (
                          <span className="badge-sentiment badge-negative" style={{ fontSize: '0.65rem' }}>
                            ⚠️ Sarcasm Alert
                          </span>
                        )}
                        <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{rev.Date}</span>
                      </div>
                    </div>
                    <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem', margin: 0, lineHeight: 1.6 }}>
                      {rev.ReviewText}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}

function round_percent(val) {
  return isNaN(val) ? 0 : Math.round(val * 10) / 10;
}
