import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../api/client';
import Layout from '../components/Layout';

const statusColors = { active: 'var(--green)', completed: 'var(--blue)', archived: 'var(--text3)' };

function ProjectModal({ onClose, onCreated }) {
  const [form, setForm] = useState({ name: '', description: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handle = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const project = await api.createProject(form);
      onCreated(project);
      onClose();
    } catch (err) { setError(err.message); }
    finally { setLoading(false); }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <div className="modal-title">New Project</div>
        <form onSubmit={handle}>
          <div className="field">
            <label className="label">Project Name</label>
            <input className="input" placeholder="My Awesome Project" value={form.name}
              onChange={e => setForm({ ...form, name: e.target.value })} required autoFocus />
          </div>
          <div className="field">
            <label className="label">Description</label>
            <textarea className="input" placeholder="What's this project about?" rows={3} value={form.description}
              onChange={e => setForm({ ...form, description: e.target.value })}
              style={{ resize: 'vertical' }} />
          </div>
          {error && <div className="error-text">{error}</div>}
          <div className="modal-footer">
            <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? <span className="spinner" /> : 'Create Project'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function Projects() {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    api.getProjects().then(setProjects).catch(console.error).finally(() => setLoading(false));
  }, []);

  return (
    <Layout>
      <div style={{ padding: '2rem', maxWidth: '1100px' }} className="page-enter">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
          <div>
            <h1 style={{ fontFamily: 'var(--font-head)', fontSize: '1.75rem', fontWeight: 800 }}>Projects</h1>
            <p style={{ color: 'var(--text2)', marginTop: '0.25rem' }}>{projects.length} project{projects.length !== 1 ? 's' : ''}</p>
          </div>
          <button className="btn btn-primary" onClick={() => setShowModal(true)}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
            New Project
          </button>
        </div>

        {loading ? (
          <div style={{ display: 'flex', justifyContent: 'center', padding: '4rem' }}><span className="spinner" style={{ width: 32, height: 32 }} /></div>
        ) : projects.length === 0 ? (
          <div className="empty-state">
            <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/></svg>
            <h3 style={{ marginTop: '1rem', fontWeight: 600 }}>No projects yet</h3>
            <p>Create your first project to start organizing tasks.</p>
            <button className="btn btn-primary" style={{ marginTop: '1rem' }} onClick={() => setShowModal(true)}>Create Project</button>
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '1rem' }}>
            {projects.map(p => (
              <div key={p.id} className="card" style={{ cursor: 'pointer', transition: 'all 0.2s', position: 'relative', overflow: 'hidden' }}
                onClick={() => navigate(`/projects/${p.id}`)}
                onMouseEnter={e => { e.currentTarget.style.borderColor = 'var(--accent)'; e.currentTarget.style.transform = 'translateY(-2px)'; }}
                onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--border)'; e.currentTarget.style.transform = 'none'; }}>
                <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: '3px', background: statusColors[p.status] }} />
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.75rem' }}>
                  <h3 style={{ fontFamily: 'var(--font-head)', fontWeight: 700, fontSize: '1rem' }}>{p.name}</h3>
                  <span style={{ fontSize: '11px', color: statusColors[p.status], background: `${statusColors[p.status]}20`, padding: '0.2rem 0.6rem', borderRadius: '100px', textTransform: 'capitalize', flexShrink: 0, marginLeft: '0.5rem' }}>{p.status}</span>
                </div>
                {p.description && <p style={{ color: 'var(--text2)', fontSize: '13px', marginBottom: '1rem', lineHeight: 1.5 }}>{p.description}</p>}
                <div style={{ display: 'flex', gap: '1.5rem', marginTop: 'auto' }}>
                  <div style={{ fontSize: '13px', color: 'var(--text2)' }}>
                    <span style={{ fontWeight: 600, color: 'var(--text)', marginRight: '0.3rem' }}>{p.task_count}</span>tasks
                  </div>
                  <div style={{ fontSize: '13px', color: 'var(--text2)' }}>
                    <span style={{ fontWeight: 600, color: 'var(--text)', marginRight: '0.3rem' }}>{p.member_count}</span>members
                  </div>
                  <div style={{ fontSize: '13px', color: 'var(--text3)', marginLeft: 'auto' }}>by {p.owner_name}</div>
                </div>
              </div>
            ))}
          </div>
        )}

        {showModal && <ProjectModal onClose={() => setShowModal(false)} onCreated={p => setProjects([p, ...projects])} />}
      </div>
    </Layout>
  );
}
