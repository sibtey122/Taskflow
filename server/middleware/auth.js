const jwt = require('jsonwebtoken');
const db = require('../db/database');

const JWT_SECRET = process.env.JWT_SECRET || 'taskflow_secret_change_in_production';

const authenticate = async (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith('Bearer ')) return res.status(401).json({ error: 'No token provided' });
  try {
    const decoded = jwt.verify(authHeader.split(' ')[1], JWT_SECRET);
    const user = await db.prepare('SELECT id, name, email, role FROM users WHERE id = ?').get(decoded.id);
    if (!user) return res.status(401).json({ error: 'User not found' });
    req.user = user;
    next();
  } catch { return res.status(401).json({ error: 'Invalid or expired token' }); }
};

const requireAdmin = (req, res, next) => {
  if (req.user.role !== 'admin') return res.status(403).json({ error: 'Admin access required' });
  next();
};

const requireProjectAccess = async (req, res, next) => {
  const projectId = req.params.projectId || req.params.id || req.body.project_id;
  if (!projectId) return next();
  const membership = await db.prepare('SELECT role FROM project_members WHERE project_id = ? AND user_id = ?').get(projectId, req.user.id);
  if (!membership && req.user.role !== 'admin') return res.status(403).json({ error: 'Not a member of this project' });
  req.projectRole = req.user.role === 'admin' ? 'admin' : membership?.role;
  next();
};

const requireProjectAdmin = (req, res, next) => {
  if (req.projectRole !== 'admin') return res.status(403).json({ error: 'Project admin access required' });
  next();
};

module.exports = { authenticate, requireAdmin, requireProjectAccess, requireProjectAdmin, JWT_SECRET };
