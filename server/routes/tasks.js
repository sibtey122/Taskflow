const express = require('express');
const { body, validationResult } = require('express-validator');
const db = require('../db/database');
const { authenticate, requireProjectAccess } = require('../middleware/auth');

const router = express.Router();
router.use(authenticate);

router.get('/', async (req, res) => {
  try {
    let tasks;
    if (req.user.role === 'admin') {
      tasks = await db.prepare(`SELECT t.*, p.name as project_name, u1.name as assignee_name, u2.name as creator_name
        FROM tasks t JOIN projects p ON p.id = t.project_id
        LEFT JOIN users u1 ON u1.id = t.assignee_id LEFT JOIN users u2 ON u2.id = t.creator_id
        ORDER BY t.created_at DESC`).all();
    } else {
      tasks = await db.prepare(`SELECT t.*, p.name as project_name, u1.name as assignee_name, u2.name as creator_name
        FROM tasks t JOIN projects p ON p.id = t.project_id
        LEFT JOIN users u1 ON u1.id = t.assignee_id LEFT JOIN users u2 ON u2.id = t.creator_id
        WHERE t.assignee_id = ? OR t.creator_id = ? OR EXISTS (
          SELECT 1 FROM project_members WHERE project_id = t.project_id AND user_id = ?)
        ORDER BY t.created_at DESC`).all(req.user.id, req.user.id, req.user.id);
    }
    res.json(tasks);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.get('/dashboard', async (req, res) => {
  try {
    const uid = req.user.id;
    const isAdmin = req.user.role === 'admin';
    const filter = isAdmin ? '' : `AND (t.assignee_id = ${uid} OR t.creator_id = ${uid} OR EXISTS (SELECT 1 FROM project_members WHERE project_id = t.project_id AND user_id = ${uid}))`;

    const [totalRow, byStatus, byPriority, overdueRow, recentTasks, myProjectsRow] = await Promise.all([
      db.prepare(`SELECT COUNT(*) as count FROM tasks t WHERE 1=1 ${filter}`).get(),
      db.prepare(`SELECT status, COUNT(*) as count FROM tasks t WHERE 1=1 ${filter} GROUP BY status`).all(),
      db.prepare(`SELECT priority, COUNT(*) as count FROM tasks t WHERE 1=1 ${filter} GROUP BY priority`).all(),
      db.prepare(`SELECT COUNT(*) as count FROM tasks t WHERE t.due_date < date('now') AND t.status != 'done' ${filter}`).get(),
      db.prepare(`SELECT t.*, p.name as project_name, u.name as assignee_name
        FROM tasks t JOIN projects p ON p.id = t.project_id LEFT JOIN users u ON u.id = t.assignee_id
        WHERE 1=1 ${filter} ORDER BY t.updated_at DESC LIMIT 5`).all(),
      isAdmin
        ? db.prepare('SELECT COUNT(*) as count FROM projects').get()
        : db.prepare('SELECT COUNT(*) as count FROM project_members WHERE user_id = ?').get(uid),
    ]);

    res.json({ total: totalRow.count, byStatus, byPriority, overdue: overdueRow.count, recentTasks, myProjects: myProjectsRow.count });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.get('/project/:projectId', requireProjectAccess, async (req, res) => {
  try {
    const tasks = await db.prepare(`SELECT t.*, u1.name as assignee_name, u2.name as creator_name
      FROM tasks t LEFT JOIN users u1 ON u1.id = t.assignee_id LEFT JOIN users u2 ON u2.id = t.creator_id
      WHERE t.project_id = ?
      ORDER BY CASE t.priority WHEN 'urgent' THEN 1 WHEN 'high' THEN 2 WHEN 'medium' THEN 3 ELSE 4 END`).all(req.params.projectId);
    res.json(tasks);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.post('/', [body('title').trim().notEmpty(), body('project_id').isInt()], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });
    const { title, description, project_id, assignee_id, priority='medium', status='todo', due_date } = req.body;
    const isMember = req.user.role === 'admin' || await db.prepare('SELECT id FROM project_members WHERE project_id = ? AND user_id = ?').get(project_id, req.user.id);
    if (!isMember) return res.status(403).json({ error: 'Not a project member' });
    const result = await db.prepare('INSERT INTO tasks (title,description,project_id,assignee_id,creator_id,priority,status,due_date) VALUES (?,?,?,?,?,?,?,?)').run(title, description||null, project_id, assignee_id||null, req.user.id, priority, status, due_date||null);
    const task = await db.prepare(`SELECT t.*, u1.name as assignee_name, u2.name as creator_name, p.name as project_name
      FROM tasks t LEFT JOIN users u1 ON u1.id = t.assignee_id LEFT JOIN users u2 ON u2.id = t.creator_id
      JOIN projects p ON p.id = t.project_id WHERE t.id = ?`).get(result.lastInsertRowid);
    res.status(201).json(task);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.get('/:id', async (req, res) => {
  try {
    const task = await db.prepare(`SELECT t.*, u1.name as assignee_name, u2.name as creator_name, p.name as project_name
      FROM tasks t LEFT JOIN users u1 ON u1.id = t.assignee_id LEFT JOIN users u2 ON u2.id = t.creator_id
      JOIN projects p ON p.id = t.project_id WHERE t.id = ?`).get(req.params.id);
    if (!task) return res.status(404).json({ error: 'Task not found' });
    const comments = await db.prepare('SELECT c.*, u.name as user_name FROM comments c JOIN users u ON u.id = c.user_id WHERE c.task_id = ? ORDER BY c.created_at ASC').all(req.params.id);
    res.json({ ...task, comments });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.put('/:id', async (req, res) => {
  try {
    const task = await db.prepare('SELECT * FROM tasks WHERE id = ?').get(req.params.id);
    if (!task) return res.status(404).json({ error: 'Task not found' });
    const { title, description, status, priority, assignee_id, due_date } = req.body;
    await db.prepare('UPDATE tasks SET title=?,description=?,status=?,priority=?,assignee_id=?,due_date=?,updated_at=CURRENT_TIMESTAMP WHERE id=?').run(
      title||task.title, description??task.description, status||task.status, priority||task.priority,
      assignee_id!==undefined?assignee_id:task.assignee_id, due_date!==undefined?due_date:task.due_date, req.params.id);
    const updated = await db.prepare(`SELECT t.*, u1.name as assignee_name, u2.name as creator_name, p.name as project_name
      FROM tasks t LEFT JOIN users u1 ON u1.id = t.assignee_id LEFT JOIN users u2 ON u2.id = t.creator_id
      JOIN projects p ON p.id = t.project_id WHERE t.id = ?`).get(req.params.id);
    res.json(updated);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.delete('/:id', async (req, res) => {
  try {
    const task = await db.prepare('SELECT * FROM tasks WHERE id = ?').get(req.params.id);
    if (!task) return res.status(404).json({ error: 'Task not found' });
    const isAdmin = req.user.role === 'admin';
    const membership = await db.prepare('SELECT role FROM project_members WHERE project_id = ? AND user_id = ?').get(task.project_id, req.user.id);
    if (!isAdmin && membership?.role !== 'admin' && task.creator_id !== req.user.id) return res.status(403).json({ error: 'Not authorized' });
    await db.prepare('DELETE FROM tasks WHERE id = ?').run(req.params.id);
    res.json({ message: 'Task deleted' });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.post('/:id/comments', [body('content').trim().notEmpty()], async (req, res) => {
  try {
    const result = await db.prepare('INSERT INTO comments (task_id,user_id,content) VALUES (?,?,?)').run(req.params.id, req.user.id, req.body.content);
    const comment = await db.prepare('SELECT c.*, u.name as user_name FROM comments c JOIN users u ON u.id = c.user_id WHERE c.id = ?').get(result.lastInsertRowid);
    res.status(201).json(comment);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

module.exports = router;
