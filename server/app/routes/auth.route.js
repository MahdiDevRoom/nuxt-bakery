import { Router } from 'express';
import db from '../sql/db.js';
import env from '../configs/env.js';
import { verify } from '../utils/password.js';
import * as schema from '../schema/index.js';

const router = Router();

// --- Login ----------------------------------------------
router.post('/login', (req, res) => {
  const result = schema.login.safeParse(req.body);

  if (!result.success) {
    return res.status(400).json({
      message: 'Invalid input data.',
      error: result.error.issues,
    });
  }

  const { username, password } = result.data;

  const user = db.prepare(`
    SELECT id, username, password, role FROM users
    WHERE username = ? 
  `).get(username);

  if (!user) {
    return res.status(401).json({ message: 'Invalid username or password.' });
  }

  const isValidPass = verify(password, user.password);

  if (!isValidPass) {
    return res.status(401).json({ message: 'Invalid username or password.' });
  }

  req.session.regenerate((err) => {
    if (err) {
      return res.status(500).json({ message: 'Could not create session.' });
    }

    req.session.user = {
      id: user.id,
      username: user.username,
      role: user.role,
    }

    req.session.save((err) => {
      if (err) {
        return res.status(500).json({ message: 'Could not save session.' });
      }

      res.status(200).json({ message: 'Login successful.' });
    });
  });
});

// --- Me -------------------------------------------------
router.get('/me', (req, res) => {
  if (!req.session.user) {
    return res.status(401).json({
      message: 'Unauthorized',
      authenticated: false,
    });
  }

  return res.status(200).json({
    user: req.session.user,
    authenticated: true,
  });
});

// --- Logout ---------------------------------------------
router.post('/logout', (req, res) => {
  req.session.destroy((err) => {
    if (err) {
      console.error('Logout Error:', err);
      return res.status(500).json({ message: 'Could not logout.' });
    }

    res.clearCookie('bakery-session', {
      httpOnly: true,
      secure: env.NODE_ENV === 'production',
      sameSite: 'lax',
    });

    return res.status(200).json({ message: 'Logout successful.' });
  })
});

// --- Export ---------------------------------------------
export default router;
