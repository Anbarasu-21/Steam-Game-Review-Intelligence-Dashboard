import { useEffect, useState } from 'react';
import {
  PieChart, Pie, Cell, Tooltip, Legend, ResponsiveContainer,
  BarChart, Bar, XAxis, YAxis, CartesianGrid,
  AreaChart, Area
} from 'recharts';
import { getAnalytics } from '../utils/api';

const COLORS = {
  positive: '#10b981',
  neutral:  '#f59e0b',
  negative: '#ef4444',
  recommended: '#3b82f6',
  not_recommended: '#ef4444'
};

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div style={{
      background: 'rgba(10,15,30,0.95)',
      border: '1px solid rgba(255,255,255,0.1)',
      borderRadius: 10,
      padding: '10px 14px',
      fontSize: '0.82rem',
    }}>
      {label && <p style={{ color: 'var(--text-secondary)', marginBottom: 6, fontWeight: 600 }}>{label}</p>}
      {payload.map((p) => (
        <div key={p.dataKey} style={{ color: p.color || 'var(--text-primary)', display: 'flex', justifyContent: 'space-between', gap: 16 }}>
          <span>{p.name || p.dataKey}</span>
          <span style={{ fontWeight: 700 }}>{p.value}</span>
        </div>
      ))}
    </div>
  );
};

export default function Analytics({ selectedGame }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const appid = selectedGame?.AppID;

  useEffect(() => {
    setLoading(true);
    getAnalytics(appid ? { appid: appid } : {})
      .then(r => setData(r.data))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [appid]);

  if (loading) {
    return (
      <div className="loader-wrapper animate-in">
        <div className="spinner-ring"></div>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>Loading analytics charts...</p>
      </div>
    );
  }

  const noData = !data || data.sentiment_distribution?.every(d => d.value === 0);

  if (noData) {
    return (
      <div className="empty-state glass-card animate-in">
        <div className="empty-state-icon">📊</div>
        <h3 style={{ color: 'var(--text-secondary)', fontFamily: 'Space Grotesk, sans-serif' }}>No analytics data</h3>
        <p>Analyze a Steam game first to populate the charts.</p>
      </div>
    );
  }

  return (
    <div className="animate-in">
      <div className="section-header">
        <div className="header-accent"></div>
        {selectedGame ? `Analytics — ${selectedGame.Name}` : 'Global Steam Game Analytics'}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: '1.25rem' }}>

        {/* 1. ML Sentiment Distribution */}
        <div className="chart-container">
          <div className="chart-title">🥧 NLP Predicted Sentiment</div>
          <ResponsiveContainer width="100%" height={260}>
            <PieChart>
              <Pie
                data={data.sentiment_distribution}
                cx="50%" cy="50%"
                innerRadius={65} outerRadius={100}
                paddingAngle={4}
                dataKey="value"
                label={({ name, percent }) => `${name} ${(percent * 100).toFixed(1)}%`}
                labelLine={false}
              >
                {data.sentiment_distribution.map((entry, i) => (
                  <Cell key={i} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip content={<CustomTooltip />} />
              <Legend wrapperStyle={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }} />
            </PieChart>
          </ResponsiveContainer>
        </div>

        {/* 2. Steam Recommendation Distribution */}
        <div className="chart-container">
          <div className="chart-title">👍 Steam Recommendations (User Vote)</div>
          <ResponsiveContainer width="100%" height={260}>
            <PieChart>
              <Pie
                data={data.steam_recommendation_distribution}
                cx="50%" cy="50%"
                innerRadius={65} outerRadius={100}
                paddingAngle={4}
                dataKey="value"
                label={({ name, percent }) => `${name} ${(percent * 100).toFixed(1)}%`}
                labelLine={false}
              >
                {data.steam_recommendation_distribution.map((entry, i) => (
                  <Cell key={i} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip content={<CustomTooltip />} />
              <Legend wrapperStyle={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }} />
            </PieChart>
          </ResponsiveContainer>
        </div>

        {/* 3. Monthly Trend */}
        <div className="chart-container" style={{ gridColumn: 'span 2' }}>
          <div className="chart-title">📅 Review Trends Over Time</div>
          <ResponsiveContainer width="100%" height={240}>
            <AreaChart data={data.monthly_trends}>
              <defs>
                <linearGradient id="gradTotal" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%"  stopColor="#6366f1" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="gradPos" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%"  stopColor="#10b981" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="gradNeg" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%"  stopColor="#ef4444" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#ef4444" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
              <XAxis dataKey="month" tick={{ fill: '#94a3b8', fontSize: 11 }} />
              <YAxis tick={{ fill: '#94a3b8', fontSize: 11 }} />
              <Tooltip content={<CustomTooltip />} />
              <Legend wrapperStyle={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }} />
              <Area type="monotone" dataKey="Reviews" stroke="#6366f1" strokeWidth={2} fill="url(#gradTotal)" />
              <Area type="monotone" dataKey="Positive" stroke="#10b981" strokeWidth={2} fill="url(#gradPos)" />
              <Area type="monotone" dataKey="Negative" stroke="#ef4444" strokeWidth={2} fill="url(#gradNeg)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* 4. Top Keywords */}
        {data.top_keywords?.length > 0 && (
          <div className="chart-container">
            <div className="chart-title">🔤 Frequently Mentioned Words</div>
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={data.top_keywords.slice(0, 10)} layout="vertical" barSize={14}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" horizontal={false} />
                <XAxis type="number" tick={{ fill: '#94a3b8', fontSize: 11 }} />
                <YAxis dataKey="text" type="category" width={85} tick={{ fill: '#94a3b8', fontSize: 11 }} />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="value" name="Occurrences" radius={[0, 6, 6, 0]} fill="url(#keyGrad)" />
                <defs>
                  <linearGradient id="keyGrad" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%"   stopColor="#06b6d4" />
                    <stop offset="100%" stopColor="#6366f1" />
                  </linearGradient>
                </defs>
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}

        {/* 5. Game Comparison */}
        {data.game_comparison?.length > 1 && (
          <div className="chart-container">
            <div className="chart-title">⚔️ Game Sentiment vs Steam Verdict</div>
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={data.game_comparison} barSize={20}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                <XAxis dataKey="game_name" tick={{ fill: '#94a3b8', fontSize: 10 }} />
                <YAxis tick={{ fill: '#94a3b8', fontSize: 11 }} />
                <Tooltip content={<CustomTooltip />} />
                <Legend wrapperStyle={{ fontSize: '0.82rem' }} />
                <Bar dataKey="Steam Rec %" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                <Bar dataKey="ML Positive %" fill="#10b981" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}

      </div>

      {/* Word pills */}
      {data.top_keywords?.length > 0 && (
        <div className="glass-card" style={{ padding: '1.5rem', marginTop: '1.25rem' }}>
          <div style={{ fontFamily: 'Space Grotesk, sans-serif', fontWeight: 600, marginBottom: '1rem', color: 'var(--text-primary)' }}>
            💬 Keyword Word Cloud
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
            {data.top_keywords.map(({ text, value }) => (
              <span key={text} className="keyword-tag" style={{ fontSize: `${Math.max(0.75, Math.min(1.1, 0.75 + value / 60))}rem` }}>
                {text}
                <span style={{ color: 'var(--text-muted)', fontSize: '0.7rem' }}>({value})</span>
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
