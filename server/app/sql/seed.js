
import env from '../configs/env.js';
import db from './db.js';
import { hash } from '../utils/password.js';

// --- Seed Owner -----------------------------------------
const owner = db.prepare(`SELECT id FROM users WHERE role = 0`).get();

if (!owner) {
  const password = hash(env.OWNER_PASSWORD);
  db.prepare(`
    INSERT INTO users (username, email, password, role)
    VALUES (?, ?, ?, 0)
  `).run(
    env.OWNER_USERNAME,
    env.OWNER_EMAIL,
    password,
  );

  console.log('Owner user created successfully.');
} else {
  console.log('Owner user already exists.');
}

db.close();
