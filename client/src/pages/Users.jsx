import { useState, useEffect } from 'react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import Layout from '../components/Layout';

export default function Users() {
  const { user: me } = useAuth();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.getUsers().then(setUsers).catch(console.error).finally(() => setLoading(false));
  }, []);

  const toggleRole = async (u) => {
    const newRole = u.role === 'admin' ? 'member' : 'admin';
    await api.updateUserRole(u.id, newRole);
    setUsers(prev => prev.map(x => x.id === u.id ? { ...x, role: newRole } : x));
  };

  return (
    <Layout>
      <div style={{ padding: '2rem', maxWidth: '900px' }} className="page-enter">
        <div style={{ marginBottom: '2rem' }}>
          <h1 style={{ fontFamily: 'var(--font-head)', fontSize: '1.75rem', fontWeight: 800 }}>User Management</h1>
          <p style={{ color: 'var(--text2)', marginTop: '0.25rem' }}>{users.length} registered users</p>
        </div>

        {loading ? (
          <div style={{ display: 'flex', justifyContent: 'center', padding: '4rem' }}><span className="spinner" style={{ width: 32, height: 32 }} /></div>
        ) : (
          <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ background: 'var(--bg3)', fontSize: '12px', color: 'var(--text2)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                  {['User', 'Email', 'Role', 'Joined', 'Actions'].map((h, i) => (
                    <th key={i} style={{ padding: '0.75rem 1.25rem', textAlign: 'left', fontWeight: 600 }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {users.map((u, i) => (
                  <tr key={u.id} style={{ borderTop: i > 0 ? '1px solid var(--border)' : 'none' }}>
                    <td style={{ padding: '1rem 1.25rem' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                        <div style={{ width: 36, height: 36, borderRadius: '50%', background: u.id === me.id ? 'var(--accent)' : 'var(--bg3)', border: '1px solid var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: '13px', flexShrink: 0 }}>
                          {u.name[0].toUpperCase()}
                        </div>
                        <div>
                          <div style={{ fontWeight: 600, fontSize: '14px' }}>{u.name}</div>
                          {u.id === me.id && <div style={{ fontSize: '11px', color: 'var(--text3)' }}>You</div>}
                        </div>
                      </div>
                    </td>
                    <td style={{ padding: '1rem 1.25rem', color: 'var(--text2)', fontSize: '14px' }}>{u.email}</td>
                    <td style={{ padding: '1rem 1.25rem' }}>
                      <span style={{ fontSize: '12px', padding: '0.25rem 0.75rem', borderRadius: '100px', background: u.role === 'admin' ? 'rgba(108,99,255,0.15)' : 'var(--bg3)', color: u.role === 'admin' ? 'var(--accent2)' : 'var(--text2)', fontWeight: 600 }}>
                        {u.role}
                      </span>
                    </td>
                    <td style={{ padding: '1rem 1.25rem', color: 'var(--text3)', fontSize: '13px' }}>
                      {new Date(u.created_at).toLocaleDateString()}
                    </td>
                    <td style={{ padding: '1rem 1.25rem' }}>
                      {u.id !== me.id && (
                        <button className="btn btn-ghost btn-sm" onClick={() => toggleRole(u)}>
                          Make {u.role === 'admin' ? 'Member' : 'Admin'}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </Layout>
  );
}
