const express = require('express');
const bcrypt = require('bcryptjs');
const db = require('./db');
const { signToken, requireAuth } = require('./auth');
const { validateCredentials, validateTask } = require('./validate');

const router = express.Router();

const toTask = (r) => ({
  id: r.id,
  title: r.title,
  description: r.description,
  dueDate: r.due_date,
  isCompleted: !!r.is_completed,
  createdAt: r.created_at,
  updatedAt: r.updated_at,
});

// ---------- Auth ----------
router.post('/auth/signup', (req, res) => {
  const errors = validateCredentials(req.body);
  if (errors.length) return res.status(400).json({ error: errors.join('. ') });
  const email = req.body.email.trim().toLowerCase();
  if (db.prepare('SELECT id FROM users WHERE email = ?').get(email))
    return res.status(409).json({ error: 'An account with that email already exists' });
  const hash = bcrypt.hashSync(req.body.password, 10);
  const info = db.prepare('INSERT INTO users (email, password_hash) VALUES (?, ?)').run(email, hash);
  const user = { id: info.lastInsertRowid, email };
  res.status(201).json({ token: signToken(user), user });
});

router.post('/auth/login', (req, res) => {
  const errors = validateCredentials(req.body);
  if (errors.length) return res.status(400).json({ error: errors.join('. ') });
  const email = req.body.email.trim().toLowerCase();
  const row = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
  if (!row || !bcrypt.compareSync(req.body.password, row.password_hash))
    return res.status(401).json({ error: 'Incorrect email or password' });
  const user = { id: row.id, email: row.email };
  res.json({ token: signToken(user), user });
});

// ---------- Tasks (all protected) ----------
router.use('/tasks', requireAuth);

router.get('/tasks', (req, res) => {
  const rows = db.prepare('SELECT * FROM tasks WHERE user_id = ? ORDER BY is_completed ASC, due_date IS NULL, due_date ASC, id DESC').all(req.user.id);
  res.json(rows.map(toTask));
});

router.post('/tasks', (req, res) => {
  const errors = validateTask(req.body);
  if (errors.length) return res.status(400).json({ error: errors.join('. ') });
  const { title, description = '', dueDate } = req.body;
  const info = db.prepare('INSERT INTO tasks (user_id, title, description, due_date) VALUES (?, ?, ?, ?)')
    .run(req.user.id, title.trim(), description, dueDate || null);
  const row = db.prepare('SELECT * FROM tasks WHERE id = ?').get(info.lastInsertRowid);
  res.status(201).json(toTask(row));
});

function updateTask(req, res) {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM tasks WHERE id = ? AND user_id = ?').get(id, req.user.id);
  if (!existing) return res.status(404).json({ error: 'Task not found' });
  const partial = req.method === 'PATCH';
  const errors = validateTask(req.body, partial);
  if (errors.length) return res.status(400).json({ error: errors.join('. ') });
  const b = req.body;
  db.prepare(`UPDATE tasks SET title = ?, description = ?, due_date = ?, is_completed = ?,
              updated_at = datetime('now') WHERE id = ?`).run(
    b.title !== undefined ? b.title.trim() : existing.title,
    b.description !== undefined ? b.description : existing.description,
    b.dueDate !== undefined ? (b.dueDate || null) : existing.due_date,
    b.isCompleted !== undefined ? (b.isCompleted ? 1 : 0) : existing.is_completed,
    id);
  res.json(toTask(db.prepare('SELECT * FROM tasks WHERE id = ?').get(id)));
}
router.put('/tasks/:id', updateTask);
router.patch('/tasks/:id', updateTask);

router.delete('/tasks/:id', (req, res) => {
  const info = db.prepare('DELETE FROM tasks WHERE id = ? AND user_id = ?').run(Number(req.params.id), req.user.id);
  if (!info.changes) return res.status(404).json({ error: 'Task not found' });
  res.status(204).end();
});

module.exports = router;
