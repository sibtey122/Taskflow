import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import Layout from '../components/Layout';

const statusLabel = { todo: 'To Do', in_progress: 'In Progress', review: 'In Review', done: 'Done' };
const priorityLabel = { low: 'Low', medium: 'Medium', high: 'High', urgent: 'Urgent' };

const StatCard = ({ label, value, color, sub }) => (
  <div className="card" style={{ position: 'relative', overflow: 'hidden' }}>
    <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: '3px', background: color }} />
    <div style={{ fontSize: '2rem', fontFamily: 'var(--font-head)', fontWeight: 800, color }}>{value}</div>
    <div style={{ color: 'var(--text2)', fontSize: '14px', marginTop: '0.25rem' }}>{label}</div>
    {sub && <div style={{ color: 'var(--text3)', fontSize: '12px', marginTop: '0.25rem' }}>{sub}</div>}
  </div>
);

export default function Dashboard() {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.getDashboard().then(setStats).catch(console.error).finally(() => setLoading(false));
  }, []);

  const byStatus = stats?.byStatus || [];
  const getStatus = (s) => byStatus.find(b => b.status === s)?.count || 0;

  const overallProgress = stats ? Math.round((getStatus('done') / (stats.total || 1)) * 100) : 0;

  return (
    <Layout>
      <div style={{ padding: '2rem', maxWidth: '1100px' }} className="page-enter">
        {/* Header */}
        <div style={{ marginBottom: '2rem' }}>
          <h1 style={{ fontFamily: 'var(--font-head)', fontSize: '1.75rem', fontWeight: 800 }}>
            Good day, {user?.name?.split(' ')[0]} 👋
          </h1>
          <p style={{ color: 'var(--text2)', marginTop: '0.25rem' }}>Here's what's happening with your projects</p>
        </div>

        {loading ? (
          <div style={{ display: 'flex', justifyContent: 'center', padding: '4rem' }}><span className="spinner" style={{ width: 32, height: 32 }} /></div>
        ) : (
          <>
            {/* Stats row */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '1rem', marginBottom: '2rem' }}>
              <StatCard label="Total Tasks" value={stats?.total || 0} color="var(--accent)" />
              <StatCard label="In Progress" value={getStatus('in_progress')} color="var(--blue)" />
              <StatCard label="In Review" value={getStatus('review')} color="var(--yellow)" />
              <StatCard label="Completed" value={getStatus('done')} color="var(--green)" />
              <StatCard label="Overdue" value={stats?.overdue || 0} color="var(--red)" sub="past due date" />
              <StatCard label="My Projects" value={stats?.myProjects || 0} color="var(--orange)" />
            </div>

            {/* Progress bar */}
            <div className="card" style={{ marginBottom: '2rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
                <span style={{ fontWeight: 600 }}>Overall Completion</span>
                <span style={{ color: 'var(--accent2)', fontWeight: 700, fontFamily: 'var(--font-head)' }}>{overallProgress}%</span>
              </div>
              <div style={{ height: 8, background: 'var(--bg3)', borderRadius: 100, overflow: 'hidden' }}>
                <div style={{ height: '100%', width: `${overallProgress}%`, background: 'linear-gradient(90deg, var(--accent), var(--green))', borderRadius: 100, transition: 'width 0.6s ease' }} />
              </div>
              <div style={{ display: 'flex', gap: '1.5rem', marginTop: '1rem', flexWrap: 'wrap' }}>
                {[['todo', 'var(--text3)'], ['in_progress', 'var(--blue)'], ['review', 'var(--yellow)'], ['done', 'var(--green)']].map(([s, c]) => (
                  <div key={s} style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '13px', color: 'var(--text2)' }}>
                    <div style={{ width: 8, height: 8, borderRadius: '50%', background: c }} />
                    {statusLabel[s]}: <strong style={{ color: c }}>{getStatus(s)}</strong>
                  </div>
                ))}
              </div>
            </div>

            {/* Recent tasks */}
            <div className="card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
                <h2 style={{ fontFamily: 'var(--font-head)', fontWeight: 700, fontSize: '1rem' }}>Recent Activity</h2>
                <Link to="/tasks" style={{ fontSize: '13px', color: 'var(--accent2)' }}>View all →</Link>
              </div>
              {stats?.recentTasks?.length ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                  {stats.recentTasks.map(task => (
                    <div key={task.id} style={{
                      display: 'flex', alignItems: 'center', gap: '1rem',
                      padding: '0.75rem', background: 'var(--bg3)', borderRadius: 'var(--radius-sm)',
                      borderLeft: `3px solid ${task.status === 'done' ? 'var(--green)' : task.status === 'in_progress' ? 'var(--blue)' : 'var(--border)'}`
                    }}>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontWeight: 500, fontSize: '14px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{task.title}</div>
                        <div style={{ color: 'var(--text3)', fontSize: '12px' }}>{task.project_name}</div>
                      </div>
                      <span className={`badge badge-${task.status}`}>{statusLabel[task.status]}</span>
                      <span className={`badge badge-${task.priority}`}>{task.priority}</span>
                      {task.assignee_name && <span style={{ fontSize: '12px', color: 'var(--text2)', whiteSpace: 'nowrap' }}>→ {task.assignee_name}</span>}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="empty-state">
                  <p>No tasks yet. <Link to="/projects" style={{ color: 'var(--accent2)' }}>Create a project</Link> to get started.</p>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </Layout>
  );
}
