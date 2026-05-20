const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const fs = require('fs');

const DB_PATH = process.env.DB_PATH || path.join(__dirname, '../data/taskflow.db');
const dataDir = path.dirname(DB_PATH);
if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });

const raw = new sqlite3.Database(DB_PATH);

// Run schema on startup
raw.serialize(() => {
  raw.run('PRAGMA journal_mode = WAL');
  raw.run('PRAGMA foreign_keys = ON');
  raw.run(`CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL, password TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'member' CHECK(role IN ('admin','member')),
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP)`);
  raw.run(`CREATE TABLE IF NOT EXISTS projects (
    id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, description TEXT,
    status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active','completed','archived')),
    owner_id INTEGER NOT NULL, created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (owner_id) REFERENCES users(id) ON DELETE CASCADE)`);
  raw.run(`CREATE TABLE IF NOT EXISTS project_members (
    id INTEGER PRIMARY KEY AUTOINCREMENT, project_id INTEGER NOT NULL,
    user_id INTEGER NOT NULL, role TEXT NOT NULL DEFAULT 'member' CHECK(role IN ('admin','member')),
    joined_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(project_id, user_id),
    FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE)`);
  raw.run(`CREATE TABLE IF NOT EXISTS tasks (
    id INTEGER PRIMARY KEY AUTOINCREMENT, title TEXT NOT NULL, description TEXT,
    status TEXT NOT NULL DEFAULT 'todo' CHECK(status IN ('todo','in_progress','review','done')),
    priority TEXT NOT NULL DEFAULT 'medium' CHECK(priority IN ('low','medium','high','urgent')),
    project_id INTEGER NOT NULL, assignee_id INTEGER, creator_id INTEGER NOT NULL,
    due_date DATE, created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
    FOREIGN KEY (assignee_id) REFERENCES users(id) ON DELETE SET NULL,
    FOREIGN KEY (creator_id) REFERENCES users(id) ON DELETE CASCADE)`);
  raw.run(`CREATE TABLE IF NOT EXISTS comments (
    id INTEGER PRIMARY KEY AUTOINCREMENT, task_id INTEGER NOT NULL,
    user_id INTEGER NOT NULL, content TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (task_id) REFERENCES tasks(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE)`);
  console.log('✅ Database ready:', DB_PATH);
});

// Convert @namedParams to ? positional
function convertParams(sql, params) {
  if (!params || Array.isArray(params)) return { sql, params: params || [] };
  if (typeof params === 'object') {
    const values = [];
    const newSql = sql.replace(/@(\w+)/g, (_, k) => { values.push(params[k]); return '?'; });
    return { sql: newSql, params: values };
  }
  return { sql, params };
}

// Promisified helpers
const q = {
  run: (sql, params) => new Promise((res, rej) => {
    const c = convertParams(sql, params);
    raw.run(c.sql, c.params, function(err) {
      err ? rej(err) : res({ lastInsertRowid: this.lastID, changes: this.changes });
    });
  }),
  get: (sql, params) => new Promise((res, rej) => {
    const c = convertParams(sql, params);
    raw.get(c.sql, c.params, (err, row) => err ? rej(err) : res(row));
  }),
  all: (sql, params) => new Promise((res, rej) => {
    const c = convertParams(sql, params);
    raw.all(c.sql, c.params, (err, rows) => err ? rej(err) : res(rows || []));
  }),
};

// better-sqlite3 compatible API (returns promises)
const db = {
  prepare: (sql) => ({
    get:  (...p) => q.get(sql, p.length === 1 && p[0] && typeof p[0] === 'object' && !Array.isArray(p[0]) ? p[0] : p.flat()),
    all:  (...p) => q.all(sql, p.length === 1 && p[0] && typeof p[0] === 'object' && !Array.isArray(p[0]) ? p[0] : p.flat()),
    run:  (...p) => q.run(sql, p.length === 1 && p[0] && typeof p[0] === 'object' && !Array.isArray(p[0]) ? p[0] : p.flat()),
  }),
  pragma: () => {},
};

module.exports = db;
