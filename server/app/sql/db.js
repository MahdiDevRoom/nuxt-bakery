
import sqlite from 'node:sqlite';
import path from 'node:path';
import fs from 'node:fs';
import env from '../configs/env.js';

// --- Path -----------------------------------------------
const dbPath = path.resolve(import.meta.dirname, '../../', env.DATABASE_PATH);
fs.mkdirSync(path.dirname(dbPath), { recursive: true });

// --- DB -------------------------------------------------
const db = new sqlite.DatabaseSync(dbPath);

db.exec('PRAGMA foreign_keys = ON;');
db.exec('PRAGMA recursive_triggers = OFF;');

// --- Users ----------------------------------------------
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT NOT NULL UNIQUE,
    email TEXT NOT NULL UNIQUE,
    password TEXT NOT NULL,
    role INTEGER NOT NULL DEFAULT 1,
    reset_code_hash TEXT,
    reset_code_expires_at TIMESTAMP
  );
`);

// --- Sessions -------------------------------------------
db.exec(`
  CREATE TABLE IF NOT EXISTS sessions (
    sid TEXT PRIMARY KEY,
    sess TEXT NOT NULL,
    expired INTEGER NOT NULL
  );
`);

// --- Products -------------------------------------------
db.exec(`
  CREATE TABLE IF NOT EXISTS products (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    slug TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL UNIQUE,
    description TEXT,
    price INTEGER NOT NULL,
    image TEXT,
    is_available INTEGER NOT NULL DEFAULT 1,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
`);

// --- Categories -----------------------------------------
db.exec(`
  CREATE TABLE IF NOT EXISTS categories (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    slug TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL UNIQUE,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
`);

// --- Product <-> Categories -----------------------------
db.exec(`
  CREATE TABLE IF NOT EXISTS product_categories (
    product_id INTEGER NOT NULL,
    category_id INTEGER NOT NULL,

    PRIMARY KEY (product_id, category_id),

    FOREIGN KEY (product_id) REFERENCES products(id),
    FOREIGN KEY (category_id) REFERENCES categories(id)
  );
`);

// --- Update Product Timestamp ---------------------------
db.exec(`
  CREATE TRIGGER IF NOT EXISTS update_product_timestamp
  AFTER UPDATE ON products
  FOR EACH ROW
  BEGIN
    UPDATE products
    SET updated_at = CURRENT_TIMESTAMP
    WHERE id = OLD.id;
  END;
`);

// --- Update Categories Timestamp ------------------------
db.exec(`
  CREATE TRIGGER IF NOT EXISTS update_categories_timestamp
  AFTER UPDATE ON categories
  FOR EACH ROW
  BEGIN
    UPDATE categories
    SET updated_at = CURRENT_TIMESTAMP
    WHERE id = OLD.id;
  END;
`);

export default db;
