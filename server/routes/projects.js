const express = require('express');
const { body, validationResult } = require('express-validator');
const db = require('../db/database');
const { authenticate, requireProjectAccess, requireProjectAdmin } = require('../middleware/auth');

const router = express.Router();
router.use(authenticate);

router.get('/', async (req, res) => {
  try {
    let projects;
    if (req.user.role === 'admin') {
      projects = await db.prepare(`SELECT p.*, u.name as owner_name,
        (SELECT COUNT(*) FROM tasks WHERE project_id = p.id) as task_count,
        (SELECT COUNT(*) FROM project_members WHERE project_id = p.id) as member_count
        FROM projects p JOIN users u ON p.owner_id = u.id ORDER BY p.created_at DESC`).all();
    } else {
      projects = await db.prepare(`SELECT p.*, u.name as owner_name, pm.role as my_role,
        (SELECT COUNT(*) FROM tasks WHERE project_id = p.id) as task_count,
        (SELECT COUNT(*) FROM project_members WHERE project_id = p.id) as member_count
        FROM projects p JOIN users u ON p.owner_id = u.id
        JOIN project_members pm ON pm.project_id = p.id AND pm.user_id = ?
        ORDER BY p.created_at DESC`).all(req.user.id);
    }
    res.json(projects);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.post('/', [body('name').trim().notEmpty()], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });
    const { name, description } = req.body;
    const result = await db.prepare('INSERT INTO projects (name, description, owner_id) VALUES (?, ?, ?)').run(name, description || null, req.user.id);
    await db.prepare('INSERT INTO project_members (project_id, user_id, role) VALUES (?, ?, ?)').run(result.lastInsertRowid, req.user.id, 'admin');
    const project = await db.prepare('SELECT p.*, u.name as owner_name FROM projects p JOIN users u ON p.owner_id = u.id WHERE p.id = ?').get(result.lastInsertRowid);
    res.status(201).json(project);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.get('/:id', requireProjectAccess, async (req, res) => {
  try {
    const project = await db.prepare('SELECT p.*, u.name as owner_name FROM projects p JOIN users u ON p.owner_id = u.id WHERE p.id = ?').get(req.params.id);
    if (!project) return res.status(404).json({ error: 'Project not found' });
    res.json(project);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.put('/:id', requireProjectAccess, requireProjectAdmin, async (req, res) => {
  try {
    const { name, description, status } = req.body;
    const project = await db.prepare('SELECT * FROM projects WHERE id = ?').get(req.params.id);
    if (!project) return res.status(404).json({ error: 'Not found' });
    await db.prepare('UPDATE projects SET name=?, description=?, status=? WHERE id=?').run(name||project.name, description??project.description, status||project.status, req.params.id);
    res.json(await db.prepare('SELECT p.*, u.name as owner_name FROM projects p JOIN users u ON p.owner_id = u.id WHERE p.id = ?').get(req.params.id));
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.delete('/:id', requireProjectAccess, requireProjectAdmin, async (req, res) => {
  try {
    await db.prepare('DELETE FROM projects WHERE id = ?').run(req.params.id);
    res.json({ message: 'Project deleted' });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.get('/:projectId/members', requireProjectAccess, async (req, res) => {
  try {
    const members = await db.prepare(`SELECT u.id, u.name, u.email, u.role as global_role, pm.role as project_role, pm.joined_at
      FROM project_members pm JOIN users u ON u.id = pm.user_id WHERE pm.project_id = ?`).all(req.params.projectId);
    res.json(members);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.post('/:projectId/members', requireProjectAccess, requireProjectAdmin, [body('email').isEmail().normalizeEmail()], async (req, res) => {
  try {
    const { email, role = 'member' } = req.body;
    const user = await db.prepare('SELECT * FROM users WHERE email = ?').get(email);
    if (!user) return res.status(404).json({ error: 'User not found' });
    const existing = await db.prepare('SELECT id FROM project_members WHERE project_id = ? AND user_id = ?').get(req.params.projectId, user.id);
    if (existing) return res.status(409).json({ error: 'Already a member' });
    await db.prepare('INSERT INTO project_members (project_id, user_id, role) VALUES (?, ?, ?)').run(req.params.projectId, user.id, role);
    res.status(201).json({ message: 'Member added', user: { id: user.id, name: user.name, email: user.email } });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.delete('/:projectId/members/:userId', requireProjectAccess, requireProjectAdmin, async (req, res) => {
  try {
    await db.prepare('DELETE FROM project_members WHERE project_id = ? AND user_id = ?').run(req.params.projectId, req.params.userId);
    res.json({ message: 'Member removed' });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

module.exports = router;
