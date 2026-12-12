import { useCallback, useEffect, useState } from 'react';
import { isSupabaseConfigured, supabase } from '../../utils/supabase.js';

export default function SupabaseTestPage({ onOpenDashboard }) {
  const [todos, setTodos] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const getTodos = useCallback(async () => {
    if (!isSupabaseConfigured || !supabase) {
      setTodos([]);
      setError('');
      return;
    }

    setLoading(true);
    setError('');
    try {
      const { data, error: queryError } = await supabase.from('todos').select();
      if (queryError) {
        setError(queryError.message);
        setTodos([]);
      } else {
        setTodos(Array.isArray(data) ? data : []);
      }
    } catch (err) {
      setError(err?.message || 'Gagal menghubungi Supabase.');
      setTodos([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    getTodos();
  }, [getTodos]);

  return (
    <main className="absen-shell">
      <section className="absen-card" aria-label="Tes koneksi Supabase">
        <div className="absen-office-banner">
          <div className="absen-office-kicker">
            <span className="absen-office-dot" aria-hidden="true" />
            <span>Supabase Connection Test</span>
          </div>
          <h1>Tabel todos</h1>
        </div>

        {!isSupabaseConfigured ? (
          <div className="absen-summary-box">
            <p style={{ fontSize: '13.5px', color: 'var(--text-primary)', fontWeight: 600 }}>
              Konfigurasi Supabase belum diisi
            </p>
            <p style={{ fontSize: '13px', color: 'var(--text-secondary)', lineHeight: 1.55 }}>
              Buat file <code>.env.local</code> di root proyek berdasarkan <code>.env.example</code>,
              isi <code>VITE_SUPABASE_URL</code> dan{' '}
              <code>VITE_SUPABASE_PUBLISHABLE_DEFAULT_KEY</code>, lalu restart{' '}
              <code>npm run dev</code>.
            </p>
          </div>
        ) : (
          <div className="absen-summary-box">
            <div className="absen-summary-row">
              <span>Status Koneksi</span>
              <strong>{loading ? 'Memuat...' : error ? 'Error' : 'Terhubung'}</strong>
            </div>

            {loading && (
              <div className="absen-skeleton" aria-busy="true">
                <div className="absen-skeleton-row">
                  <span className="skeleton-bar" style={{ width: '44%', height: '13px' }} />
                  <span className="skeleton-bar" style={{ width: '36%', height: '13px' }} />
                </div>
                <div className="absen-skeleton-row">
                  <span className="skeleton-bar" style={{ width: '58%', height: '13px' }} />
                  <span className="skeleton-bar" style={{ width: '28%', height: '13px' }} />
                </div>
              </div>
            )}

            {error && (
              <div style={{ fontSize: '13px', color: '#dc2626', lineHeight: 1.5 }}>
                <strong>Error:</strong> {error}
                <p style={{ marginTop: '6px', color: 'var(--text-muted)', fontSize: '12px' }}>
                  Pastikan tabel <code>todos</code> sudah dibuat di Supabase dan memiliki policy
                  RLS <code>SELECT</code> untuk akses yang sesuai.
                </p>
              </div>
            )}

            {!loading && !error && todos.length === 0 && (
              <p style={{ fontSize: '13px', color: 'var(--text-muted)' }}>
                Koneksi berhasil, tetapi tabel <code>todos</code> masih kosong.
              </p>
            )}

            {!loading && !error && todos.length > 0 && (
              <ul style={{ margin: 0, paddingLeft: '18px', display: 'grid', gap: '6px' }}>
                {todos.map((todo) => (
                  <li key={todo.id} style={{ fontSize: '13.5px', color: 'var(--text-primary)' }}>
                    {todo.name ?? todo.title ?? JSON.stringify(todo)}
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
          <button
            type="button"
            className={`btn btn-primary${loading ? ' btn--loading' : ''}`}
            style={{ flex: 1 }}
            onClick={getTodos}
            disabled={!isSupabaseConfigured || loading}
          >
            {loading ? 'Memuat...' : 'Muat Ulang'}
          </button>
          <button type="button" className="btn" style={{ flex: 1 }} onClick={onOpenDashboard}>
            Kembali ke Dashboard
          </button>
        </div>

        <footer className="absen-footer">
          <p className="absen-footer-note">
            Halaman ini hanya untuk menguji query <code>supabase.from(&apos;todos&apos;).select()</code>{' '}
            tanpa mengubah data Dashboard GSU Absensi.
          </p>
        </footer>
      </section>
    </main>
  );
}
