import multer from 'multer';
import path from 'node:path';
import fs from 'node:fs';
import crypto from 'node:crypto';

// --- Upload Directory -----------------------------------
const uploadDir = path.resolve(
  import.meta.dirname,
  '../../',
  'upload/images/products'
);

fs.mkdirSync(uploadDir, { recursive: true });

// --- Allowed Image Types --------------------------------
const allowedTypes = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
};

// --- Storage --------------------------------------------
const storage = multer.diskStorage({
  destination: (_, __, callback) => {
    callback(null, uploadDir);
  },

  filename: (_, file, callback) => {
    const extension = allowedTypes[file.mimetype];
    callback(null, `${crypto.randomUUID()}${extension}`);
  },
});

// --- File Filter ----------------------------------------
const fileFilter = (_, file, callback) => {
  if (!allowedTypes[file.mimetype]) {
    return callback(new Error('Invalid image format.'));
  }

  callback(null, true);
};

// --- Upload ---------------------------------------------
const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 5 * 1024 * 1024,
  },
});

// --- Export ---------------------------------------------
export const uploadProductImage = upload.single('image');
