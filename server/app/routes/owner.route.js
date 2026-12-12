
import { Router } from 'express';
import db from '../sql/db.js';
import * as schema from '../schema/index.js';
import { hash } from '../utils/password.js';

const router = Router();

// --- Create Admin ---------------------------------------
router.post('/admins', (req, res) => {
  const result = schema.register.safeParse(req.body);

  if (!result.success) {
    return res.status(400).json({
      message: 'Invalid admin data.',
      error: result.error.issues,
    });
  }

  const { username, email, password } = result.data;

  const existing = db.prepare(`
    SELECT id FROM users
    WHERE username = ? OR email = ?
  `).get(username, email);

  if (existing) {
    return res.status(409).json({ message: 'Username or email already exists.' });
  }

  const passwordHash = hash(password);

  const admin = db.prepare(`
    INSERT INTO users (username, email, password, role)
    VALUES (?, ?, ?, 1)
  `).run(username, email, passwordHash);

  return res.status(201).json({
    message: 'Admin created successfully.',
    admin: {
      id: Number(admin.lastInsertRowid),
      username,
      email,
      role: 1,
    },
  });
});

// --- Get Admins -----------------------------------------
router.get('/admins', (_, res) => {
  const admins = db.prepare(`
    SELECT id, username, email, role
    FROM users
    WHERE role = 1
    ORDER BY id ASC
  `).all();

  return res.status(200).json({ admins });
});

// --- Update Admin ---------------------------------------
router.patch('/admins/:id', (req, res) => {
  const idResult = schema.id.safeParse(req.params.id);

  if (!idResult.success) {
    return res.status(400).json({ message: 'Invalid admin ID.' });
  }

  const id = idResult.data;

  const result = schema.updateAdmin.safeParse(req.body);

  if (!result.success) {
    return res.status(400).json({
      message: 'Invalid admin data.',
      error: result.error.issues,
    });
  }

  const admin = db.prepare(`
    SELECT id FROM users
    WHERE id = ? AND role = 1
  `).get(id);

  if (!admin) {
    return res.status(404).json({ message: 'Admin not found.' });
  }

  const { username, email, password } = result.data;

  if (username !== undefined || email !== undefined) {
    const existing = db.prepare(`
      SELECT id FROM users
      WHERE (username = ? OR email = ?)
      AND id != ?
    `).get(
      username ?? null,
      email ?? null,
      id
    );

    if (existing) {
      return res.status(409).json({ message: 'Username or email already exists.' });
    }
  }

  const fields = [];
  const values = [];

  if (username !== undefined) {
    fields.push('username = ?');
    values.push(username);
  }

  if (email !== undefined) {
    fields.push('email = ?');
    values.push(email);
  }

  if (password !== undefined) {
    fields.push('password = ?');
    values.push(hash(password));
  }

  db.prepare(`
    UPDATE users
    SET ${fields.join(', ')}
    WHERE id = ? AND role = 1
  `).run(...values, id);

  return res.status(200).json({ message: 'Admin updated successfully.' });
});

// --- Delete Admin ---------------------------------------
router.delete('/admins/:id', (req, res) => {
  const result = schema.id.safeParse(req.params.id);

  if (!result.success) {
    return res.status(400).json({ message: 'Invalid admin ID.' });
  }

  const id = result.data;

  const deleted = db.prepare(`
    DELETE FROM users
    WHERE id = ? AND role = 1
  `).run(id);

  if (deleted.changes === 0) {
    return res.status(404).json({ message: 'Admin not found.' });
  }

  return res.status(200).json({ message: 'Admin deleted successfully.' });
});

// --- Export ---------------------------------------------
export default router;
