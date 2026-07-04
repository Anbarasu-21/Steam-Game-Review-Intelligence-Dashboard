import { useState } from 'react';
import { scrapeProduct } from '../utils/api';

export default function ScraperForm({ onProductAdded, onSelectProduct }) {
  const [form, setForm]       = useState({ product_name: '', url: '', category: '', brand: '' });
  const [loading, setLoading] = useState(false);
  const [result, setResult]   = useState(null);
  const [error, setError]     = useState('');

  const handleChange = (e) => {
    setForm(f => ({ ...f, [e.target.name]: e.target.value }));
    setResult(null);
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.product_name && !form.url) {
      setError('Please enter a Product Name or URL.');
      return;
    }
    setLoading(true);
    setResult(null);
    setError('');
    try {
      const res = await scrapeProduct({ ...form, force_scrape: false });
      setResult(res.data);
      onProductAdded && onProductAdded(res.data.product);
    } catch (err) {
      const msg = err.response?.data?.error || 'Failed to connect to backend. Is Flask running?';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleViewDashboard = () => {
    result?.product && onSelectProduct && onSelectProduct(result.product);
  };

  return (
    <div className="animate-in">
      {/* Header */}
      <div className="section-header" style={{ marginBottom: '1.5rem' }}>
        <div className="header-accent"></div>
        Analyze a Product
      </div>

      <div className="form-card">
        <form onSubmit={handleSubmit}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '1.25rem' }}>

            {/* Product Name */}
            <div>
              <label className="form-label-custom" htmlFor="product_name">
                🏷️ Product Name <span style={{ color: 'var(--accent-red)' }}>*</span>
              </label>
              <input
                id="product_name"
                name="product_name"
                type="text"
                className="form-control-custom"
                placeholder="e.g. Samsung Galaxy S24"
                value={form.product_name}
                onChange={handleChange}
              />
            </div>

            {/* URL */}
            <div>
              <label className="form-label-custom" htmlFor="url">
                🔗 Product URL <span style={{ color: 'var(--text-muted)', fontWeight: 400, textTransform: 'none', letterSpacing: 0 }}>(optional)</span>
              </label>
              <input
                id="url"
                name="url"
                type="url"
                className="form-control-custom"
                placeholder="https://www.amazon.com/dp/..."
                value={form.url}
                onChange={handleChange}
              />
            </div>

            {/* Category */}
            <div>
              <label className="form-label-custom" htmlFor="category">📂 Category</label>
              <select id="category" name="category" className="form-control-custom" value={form.category} onChange={handleChange}>
                <option value="">Auto Detect</option>
                <option value="smartphone">Smartphone</option>
                <option value="laptop">Laptop</option>
                <option value="headphones">Headphones</option>
                <option value="coffee maker">Coffee Maker</option>
                <option value="general">General</option>
              </select>
            </div>

            {/* Brand */}
            <div>
              <label className="form-label-custom" htmlFor="brand">🏢 Brand</label>
              <input
                id="brand"
                name="brand"
                type="text"
                className="form-control-custom"
                placeholder="e.g. Samsung, Apple..."
                value={form.brand}
                onChange={handleChange}
              />
            </div>
          </div>

          {/* Error */}
          {error && (
            <div className="alert-custom alert-danger" style={{ marginTop: '1.25rem' }}>
              ⚠️ {error}
            </div>
          )}

          {/* Success */}
          {result && (
            <div className="alert-custom alert-success" style={{ marginTop: '1.25rem', flexDirection: 'column', gap: '0.5rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: 600 }}>
                ✅ Analysis complete!
                {result.is_fallback && (
                  <span style={{ fontSize: '0.75rem', fontWeight: 400, color: 'var(--accent-amber)', marginLeft: '0.5rem' }}>
                    (Using AI-generated reviews — live scraping was blocked)
                  </span>
                )}
              </div>
              <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                <strong style={{ color: 'var(--accent-green)' }}>{result.scraped_count}</strong> reviews analyzed for <strong>{result.product?.ProductName}</strong>
              </div>
              <button type="button" className="btn-primary-custom" style={{ alignSelf: 'flex-start', marginTop: '0.4rem', padding: '0.5rem 1.25rem', fontSize: '0.85rem' }} onClick={handleViewDashboard}>
                📊 View Dashboard →
              </button>
            </div>
          )}

          {/* Submit */}
          <div style={{ marginTop: '1.5rem', display: 'flex', gap: '1rem', alignItems: 'center' }}>
            <button type="submit" className="btn-primary-custom" disabled={loading} id="scrape-submit-btn">
              {loading ? (
                <>
                  <span className="spinner-ring" style={{ width: 18, height: 18, borderWidth: 2 }}></span>
                  Analyzing Reviews...
                </>
              ) : (
                <> 🚀 Analyze Product </>
              )}
            </button>
            {loading && (
              <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                Scraping → Preprocessing → ML Inference → Saving...
              </span>
            )}
          </div>
        </form>

        {/* Info Box */}
        <div style={{ marginTop: '2rem', padding: '1rem', background: 'rgba(99,102,241,0.06)', borderRadius: 'var(--radius-md)', border: '1px solid rgba(99,102,241,0.15)' }}>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.82rem', lineHeight: 1.7, margin: 0 }}>
            <span style={{ color: 'var(--accent-purple)', fontWeight: 600 }}>How it works:</span> Enter a product name (and optionally a URL). The system will
            attempt to scrape real reviews via BeautifulSoup → clean text with Pandas → tokenize &amp; lemmatize via NLTK → run
            TF-IDF + Logistic Regression sentiment inference → store in the database → and display results instantly.
          </p>
        </div>
      </div>
    </div>
  );
}
