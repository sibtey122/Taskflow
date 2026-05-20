import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api/client';
import Layout from '../components/Layout';

const STATUS_LABEL = { todo: 'To Do', in_progress: 'In Progress', review: 'In Review', done: 'Done' };

export default function Tasks() {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState({ status: '', priority: '' });
  const navigate = useNavigate();

  useEffect(() => {
    api.getTasks().then(setTasks).catch(console.error).finally(() => setLoading(false));
  }, []);

  const filtered = tasks.filter(t =>
    (!filter.status || t.status === filter.status) &&
    (!filter.priority || t.priority === filter.priority)
  );

  const updateStatus = async (task, status) => {
    const updated = await api.updateTask(task.id, { status });
    setTasks(prev => prev.map(t => t.id === updated.id ? updated : t));
  };

  const isOverdue = (task) => task.due_date && new Date(task.due_date) < new Date() && task.status !== 'done';

  return (
    <Layout>
      <div style={{ padding: '2rem', maxWidth: '1000px' }} className="page-enter">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <h1 style={{ fontFamily: 'var(--font-head)', fontSize: '1.75rem', fontWeight: 800 }}>My Tasks</h1>
            <p style={{ color: 'var(--text2)', marginTop: '0.25rem' }}>{filtered.length} task{filtered.length !== 1 ? 's' : ''}</p>
          </div>
          <div style={{ display: 'flex', gap: '0.75rem' }}>
            <select className="input" style={{ width: 'auto' }} value={filter.status} onChange={e => setFilter({ ...filter, status: e.target.value })}>
              <option value="">All Statuses</option>
              {['todo', 'in_progress', 'review', 'done'].map(s => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
            </select>
            <select className="input" style={{ width: 'auto' }} value={filter.priority} onChange={e => setFilter({ ...filter, priority: e.target.value })}>
              <option value="">All Priorities</option>
              {['low', 'medium', 'high', 'urgent'].map(p => <option key={p} value={p}>{p.charAt(0).toUpperCase() + p.slice(1)}</option>)}
            </select>
          </div>
        </div>

        {loading ? (
          <div style={{ display: 'flex', justifyContent: 'center', padding: '4rem' }}><span className="spinner" style={{ width: 32, height: 32 }} /></div>
        ) : filtered.length === 0 ? (
          <div className="empty-state">
            <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><polyline points="9 11 12 14 22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg>
            <h3 style={{ marginTop: '1rem', fontWeight: 600 }}>No tasks found</h3>
            <p>{filter.status || filter.priority ? 'Try adjusting your filters.' : 'Tasks assigned to you or created by you will appear here.'}</p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            {filtered.map(task => (
              <div key={task.id} className="card" style={{
                padding: '1rem 1.25rem', display: 'flex', alignItems: 'center', gap: '1rem',
                borderLeft: `4px solid ${isOverdue(task) ? 'var(--red)' : task.status === 'done' ? 'var(--green)' : 'var(--border)'}`,
                cursor: 'pointer', transition: 'all 0.2s'
              }}
              onMouseEnter={e => e.currentTarget.style.background = 'var(--surface2)'}
              onMouseLeave={e => e.currentTarget.style.background = 'var(--surface)'}>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontWeight: 500, display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.25rem' }}>
                    <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{task.title}</span>
                    {isOverdue(task) && <span style={{ fontSize: '11px', color: 'var(--red)', flexShrink: 0 }}>OVERDUE</span>}
                  </div>
                  <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
                    <span style={{ fontSize: '12px', color: 'var(--accent2)', cursor: 'pointer' }} onClick={() => navigate(`/projects/${task.project_id}`)}>{task.project_name}</span>
                    {task.assignee_name && <span style={{ fontSize: '12px', color: 'var(--text3)' }}>→ {task.assignee_name}</span>}
                    {task.due_date && <span style={{ fontSize: '12px', color: isOverdue(task) ? 'var(--red)' : 'var(--text3)' }}>📅 {task.due_date}</span>}
                  </div>
                </div>
                <span className={`badge badge-${task.priority}`}>{task.priority}</span>
                <select className="input" style={{ padding: '0.3rem 0.6rem', fontSize: '12px', width: 'auto' }} value={task.status}
                  onChange={e => { e.stopPropagation(); updateStatus(task, e.target.value); }}>
                  {['todo', 'in_progress', 'review', 'done'].map(s => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
                </select>
              </div>
            ))}
          </div>
        )}
      </div>
    </Layout>
  );
}
