import { useEffect, useState } from 'react';
import { getProducts, deleteProduct } from '../utils/api';

export default function ProductSelector({ selectedProduct, onSelectProduct }) {
  const [products, setProducts] = useState([]);
  const [loading, setLoading]   = useState(true);

  const loadProducts = () => {
    setLoading(true);
    getProducts()
      .then(r => setProducts(r.data))
      .catch(console.error)
      .finally(() => setLoading(false));
  };

  useEffect(() => { loadProducts(); }, []);

  const handleDelete = async (e, id, name) => {
    e.stopPropagation();
    if (!window.confirm(`Delete "${name}" and all its reviews?`)) return;
    await deleteProduct(id).catch(console.error);
    loadProducts();
    if (selectedProduct?.ProductID === id) onSelectProduct(null);
  };

  if (loading) return null;
  if (!products.length) return null;

  return (
    <div className="glass-card animate-in" style={{ padding: '1.25rem', marginBottom: '1.5rem' }}>
      <div style={{ fontFamily: 'Space Grotesk, sans-serif', fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '0.85rem' }}>
        📦 Analyzed Products
      </div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
        <button
          className={!selectedProduct ? 'btn-primary-custom' : 'btn-ghost-custom'}
          onClick={() => onSelectProduct(null)}
          style={{ padding: '0.4rem 1rem', fontSize: '0.82rem' }}
        >
          🌐 All Products
        </button>
        {products.map(p => (
          <div key={p.ProductID} style={{ display: 'flex', alignItems: 'center', gap: 0 }}>
            <button
              className={selectedProduct?.ProductID === p.ProductID ? 'btn-primary-custom' : 'btn-ghost-custom'}
              onClick={() => onSelectProduct(p)}
              style={{ padding: '0.4rem 0.9rem', fontSize: '0.82rem', borderRadius: '8px 0 0 8px' }}
            >
              {p.ProductName.length > 22 ? p.ProductName.substring(0, 22) + '…' : p.ProductName}
            </button>
            <button
              onClick={(e) => handleDelete(e, p.ProductID, p.ProductName)}
              className="btn-danger-custom"
              style={{ borderRadius: '0 8px 8px 0', borderLeft: 'none', height: '100%', padding: '0.4rem 0.5rem' }}
              title="Delete product"
            >
              🗑
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
