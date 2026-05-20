import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import Layout from '../components/Layout';

const STATUS = ['todo', 'in_progress', 'review', 'done'];
const STATUS_LABEL = { todo: 'To Do', in_progress: 'In Progress', review: 'In Review', done: 'Done' };
const PRIORITY = ['low', 'medium', 'high', 'urgent'];
const PRIORITY_COLORS = { low: 'var(--text3)', medium: 'var(--blue)', high: 'var(--yellow)', urgent: 'var(--red)' };

function TaskModal({ projectId, members, task, onClose, onSaved }) {
  const [form, setForm] = useState(task ? {
    title: task.title, description: task.description || '', status: task.status,
    priority: task.priority, assignee_id: task.assignee_id || '', due_date: task.due_date || ''
  } : { title: '', description: '', status: 'todo', priority: 'medium', assignee_id: '', due_date: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handle = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const data = { ...form, project_id: projectId, assignee_id: form.assignee_id || null, due_date: form.due_date || null };
      const saved = task ? await api.updateTask(task.id, data) : await api.createTask(data);
      onSaved(saved);
      onClose();
    } catch (err) { setError(err.message); }
    finally { setLoading(false); }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" style={{ maxWidth: '540px' }} onClick={e => e.stopPropagation()}>
        <div className="modal-title">{task ? 'Edit Task' : 'New Task'}</div>
        <form onSubmit={handle}>
          <div className="field">
            <label className="label">Task Title</label>
            <input className="input" placeholder="What needs to be done?" value={form.title}
              onChange={e => setForm({ ...form, title: e.target.value })} required autoFocus />
          </div>
          <div className="field">
            <label className="label">Description</label>
            <textarea className="input" placeholder="Add more details..." rows={3} value={form.description}
              onChange={e => setForm({ ...form, description: e.target.value })} style={{ resize: 'vertical' }} />
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
            <div className="field">
              <label className="label">Status</label>
              <select className="input" value={form.status} onChange={e => setForm({ ...form, status: e.target.value })}>
                {STATUS.map(s => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
              </select>
            </div>
            <div className="field">
              <label className="label">Priority</label>
              <select className="input" value={form.priority} onChange={e => setForm({ ...form, priority: e.target.value })}>
                {PRIORITY.map(p => <option key={p} value={p}>{p.charAt(0).toUpperCase() + p.slice(1)}</option>)}
              </select>
            </div>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
            <div className="field">
              <label className="label">Assignee</label>
              <select className="input" value={form.assignee_id} onChange={e => setForm({ ...form, assignee_id: e.target.value })}>
                <option value="">Unassigned</option>
                {members.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
              </select>
            </div>
            <div className="field">
              <label className="label">Due Date</label>
              <input className="input" type="date" value={form.due_date}
                onChange={e => setForm({ ...form, due_date: e.target.value })} />
            </div>
          </div>
          {error && <div className="error-text">{error}</div>}
          <div className="modal-footer">
            <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? <span className="spinner" /> : (task ? 'Save Changes' : 'Create Task')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function AddMemberModal({ projectId, onClose, onAdded }) {
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('member');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handle = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await api.addProjectMember(projectId, { email, role });
      onAdded();
      onClose();
    } catch (err) { setError(err.message); }
    finally { setLoading(false); }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <div className="modal-title">Add Team Member</div>
        <form onSubmit={handle}>
          <div className="field">
            <label className="label">Email Address</label>
            <input className="input" type="email" placeholder="member@example.com" value={email}
              onChange={e => setEmail(e.target.value)} required autoFocus />
          </div>
          <div className="field">
            <label className="label">Project Role</label>
            <select className="input" value={role} onChange={e => setRole(e.target.value)}>
              <option value="member">Member</option>
              <option value="admin">Admin</option>
            </select>
          </div>
          {error && <div className="error-text">{error}</div>}
          <div className="modal-footer">
            <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? <span className="spinner" /> : 'Add Member'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function ProjectDetail() {
  const { id } = useParams();
  const { user, isAdmin } = useAuth();
  const navigate = useNavigate();
  const [project, setProject] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('board');
  const [showTaskModal, setShowTaskModal] = useState(false);
  const [showMemberModal, setShowMemberModal] = useState(false);
  const [editTask, setEditTask] = useState(null);

  const myRole = members.find(m => m.id === user.id)?.project_role;
  const canManage = isAdmin || myRole === 'admin';

  const load = async () => {
    const [proj, ts, ms] = await Promise.all([api.getProject(id), api.getProjectTasks(id), api.getProjectMembers(id)]);
    setProject(proj); setTasks(ts); setMembers(ms);
    setLoading(false);
  };

  useEffect(() => { load(); }, [id]);

  const handleDeleteProject = async () => {
    if (!confirm('Delete this project and all its tasks?')) return;
    await api.deleteProject(id);
    navigate('/projects');
  };

  const handleDeleteTask = async (taskId) => {
    if (!confirm('Delete this task?')) return;
    await api.deleteTask(taskId);
    setTasks(tasks.filter(t => t.id !== taskId));
  };

  const handleTaskSaved = (savedTask) => {
    setTasks(prev => {
      const exists = prev.find(t => t.id === savedTask.id);
      return exists ? prev.map(t => t.id === savedTask.id ? savedTask : t) : [savedTask, ...prev];
    });
  };

  const updateStatus = async (task, status) => {
    const updated = await api.updateTask(task.id, { status });
    setTasks(prev => prev.map(t => t.id === updated.id ? updated : t));
  };

  if (loading) return <Layout><div style={{ display: 'flex', justifyContent: 'center', padding: '4rem' }}><span className="spinner" style={{ width: 32, height: 32 }} /></div></Layout>;
  if (!project) return <Layout><div style={{ padding: '2rem' }}>Project not found</div></Layout>;

  const tasksByStatus = STATUS.reduce((acc, s) => ({ ...acc, [s]: tasks.filter(t => t.status === s) }), {});

  return (
    <Layout>
      <div style={{ padding: '2rem', maxWidth: '1200px' }} className="page-enter">
        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <div style={{ color: 'var(--text3)', fontSize: '13px', marginBottom: '0.25rem' }}>
              <span style={{ cursor: 'pointer', color: 'var(--accent2)' }} onClick={() => navigate('/projects')}>Projects</span> /
            </div>
            <h1 style={{ fontFamily: 'var(--font-head)', fontSize: '1.75rem', fontWeight: 800 }}>{project.name}</h1>
            {project.description && <p style={{ color: 'var(--text2)', marginTop: '0.25rem' }}>{project.description}</p>}
          </div>
          <div style={{ display: 'flex', gap: '0.75rem' }}>
            <button className="btn btn-primary btn-sm" onClick={() => { setEditTask(null); setShowTaskModal(true); }}>+ New Task</button>
            {canManage && <button className="btn btn-ghost btn-sm" onClick={() => setShowMemberModal(true)}>+ Member</button>}
            {canManage && <button className="btn btn-danger btn-sm" onClick={handleDeleteProject}>Delete</button>}
          </div>
        </div>

        {/* Tabs */}
        <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1.5rem', borderBottom: '1px solid var(--border)', paddingBottom: '0' }}>
          {['board', 'list', 'members'].map(t => (
            <button key={t} onClick={() => setTab(t)} style={{
              background: 'none', border: 'none', color: tab === t ? 'var(--accent2)' : 'var(--text2)',
              borderBottom: tab === t ? '2px solid var(--accent2)' : '2px solid transparent',
              padding: '0.5rem 1rem', fontSize: '14px', fontWeight: 500, cursor: 'pointer',
              textTransform: 'capitalize', transition: 'all 0.2s', marginBottom: '-1px'
            }}>{t}</button>
          ))}
        </div>

        {/* Board View */}
        {tab === 'board' && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '1rem', overflowX: 'auto' }}>
            {STATUS.map(status => (
              <div key={status} style={{ minWidth: '200px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.75rem' }}>
                  <span style={{ fontWeight: 600, fontSize: '13px' }}>{STATUS_LABEL[status]}</span>
                  <span style={{ background: 'var(--bg3)', color: 'var(--text3)', fontSize: '11px', padding: '0.1rem 0.5rem', borderRadius: '100px' }}>{tasksByStatus[status].length}</span>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                  {tasksByStatus[status].map(task => (
                    <div key={task.id} className="card" style={{ padding: '0.875rem', cursor: 'pointer' }}
                      onClick={() => { setEditTask(task); setShowTaskModal(true); }}>
                      <div style={{ fontSize: '13px', fontWeight: 500, marginBottom: '0.5rem' }}>{task.title}</div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{ width: 8, height: 8, borderRadius: '50%', background: PRIORITY_COLORS[task.priority], display: 'inline-block' }} title={task.priority} />
                        {task.assignee_name && <span style={{ fontSize: '11px', color: 'var(--text3)' }}>{task.assignee_name.split(' ')[0]}</span>}
                        {task.due_date && <span style={{ fontSize: '11px', color: new Date(task.due_date) < new Date() && task.status !== 'done' ? 'var(--red)' : 'var(--text3)' }}>{task.due_date}</span>}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* List View */}
        {tab === 'list' && (
          <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
            {tasks.length === 0 ? (
              <div className="empty-state"><p>No tasks yet. <button className="btn btn-primary btn-sm" style={{ marginTop: '1rem' }} onClick={() => setShowTaskModal(true)}>Add first task</button></p></div>
            ) : (
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr style={{ background: 'var(--bg3)', fontSize: '12px', color: 'var(--text2)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                    {['Task', 'Status', 'Priority', 'Assignee', 'Due Date', ''].map((h, i) => (
                      <th key={i} style={{ padding: '0.75rem 1rem', textAlign: 'left', fontWeight: 600 }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {tasks.map((task, i) => (
                    <tr key={task.id} style={{ borderTop: i > 0 ? '1px solid var(--border)' : 'none' }}>
                      <td style={{ padding: '0.875rem 1rem' }}>
                        <div style={{ fontWeight: 500, fontSize: '14px' }}>{task.title}</div>
                        {task.description && <div style={{ color: 'var(--text3)', fontSize: '12px', marginTop: '2px' }}>{task.description.slice(0, 60)}{task.description.length > 60 ? '…' : ''}</div>}
                      </td>
                      <td style={{ padding: '0.875rem 1rem' }}>
                        <select className="input" style={{ padding: '0.25rem 0.5rem', fontSize: '12px', width: 'auto' }} value={task.status} onChange={e => updateStatus(task, e.target.value)}>
                          {STATUS.map(s => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
                        </select>
                      </td>
                      <td style={{ padding: '0.875rem 1rem' }}><span className={`badge badge-${task.priority}`}>{task.priority}</span></td>
                      <td style={{ padding: '0.875rem 1rem', color: 'var(--text2)', fontSize: '13px' }}>{task.assignee_name || '—'}</td>
                      <td style={{ padding: '0.875rem 1rem', fontSize: '13px', color: task.due_date && new Date(task.due_date) < new Date() && task.status !== 'done' ? 'var(--red)' : 'var(--text2)' }}>{task.due_date || '—'}</td>
                      <td style={{ padding: '0.875rem 1rem' }}>
                        <div style={{ display: 'flex', gap: '0.4rem' }}>
                          <button className="btn btn-ghost btn-sm" onClick={() => { setEditTask(task); setShowTaskModal(true); }}>Edit</button>
                          <button className="btn btn-danger btn-sm" onClick={() => handleDeleteTask(task.id)}>Del</button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}

        {/* Members View */}
        {tab === 'members' && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '1rem' }}>
            {members.map(m => (
              <div key={m.id} className="card" style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                <div style={{ width: 44, height: 44, borderRadius: '50%', background: 'var(--accent)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: '16px', flexShrink: 0 }}>
                  {m.name[0].toUpperCase()}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontWeight: 600 }}>{m.name}</div>
                  <div style={{ color: 'var(--text3)', fontSize: '13px' }}>{m.email}</div>
                </div>
                <div>
                  <span style={{ fontSize: '11px', padding: '0.2rem 0.6rem', borderRadius: '100px', background: m.project_role === 'admin' ? 'rgba(108,99,255,0.15)' : 'var(--bg3)', color: m.project_role === 'admin' ? 'var(--accent2)' : 'var(--text2)' }}>{m.project_role}</span>
                </div>
                {canManage && m.id !== user.id && (
                  <button className="btn btn-danger btn-sm" onClick={async () => { await api.removeProjectMember(id, m.id); load(); }}>×</button>
                )}
              </div>
            ))}
          </div>
        )}

        {showTaskModal && <TaskModal projectId={id} members={members} task={editTask} onClose={() => { setShowTaskModal(false); setEditTask(null); }} onSaved={handleTaskSaved} />}
        {showMemberModal && <AddMemberModal projectId={id} onClose={() => setShowMemberModal(false)} onAdded={load} />}
      </div>
    </Layout>
  );
}
