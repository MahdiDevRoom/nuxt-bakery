import crypto from 'node:crypto';

// --- Hash Password --------------------------------------
export function hash(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
};

// --- Verify Password ------------------------------------
export function verify(password, storedHash) {
  const [salt, key] = storedHash.split(':');
  const hash = crypto.scryptSync(password, salt, 64);
  const original = Buffer.from(key, 'hex');
  return crypto.timingSafeEqual(hash, original);
};
