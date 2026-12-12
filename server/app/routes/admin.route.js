
import fs from 'node:fs';
import path from 'node:path';
import { Router } from 'express';
import { z } from 'zod';
import db from '../sql/db.js';
import * as schema from '../schema/index.js';
import { uploadProductImage } from '../middlewares/upload.middleware.js';

const router = Router();

// --- Helpers --------------------------------------------
const removeUploadedImage = (req) => {
  if (!req.file) return;

  try {
    fs.unlinkSync(req.file.path);
  } catch (error) {
    console.error('Could not delete uploaded image:', error);
  }
};

// --- Create Category ------------------------------------
router.post('/category', (req, res) => {
  const result = schema.createCategory.safeParse(req.body);

  if (!result.success) {
    return res.status(400).json({
      message: 'Invalid input data.',
      errors: result.error.issues,
    });
  }

  const { slug, name } = result.data;

  const existing = db.prepare(`
    SELECT id FROM categories
    WHERE slug = ? OR name = ?
  `).get(slug, name);

  if (existing) {
    return res.status(409).json({ message: 'Category already exists.' });
  }

  const category = db.prepare(`
    INSERT INTO categories (slug, name)
    VALUES (?, ?)
  `).run(slug, name);

  return res.status(201).json({
    message: 'Category created successfully.',
    id: Number(category.lastInsertRowid),
  });
});

// --- Update Category ------------------------------------
router.patch('/category/:id', (req, res) => {
  const id = z.coerce.number().int().positive().safeParse(req.params.id);

  if (!id.success) {
    return res.status(400).json({
      message: 'Invalid category ID.',
    });
  }

  const result = schema.updateCategory.safeParse(req.body);

  if (!result.success) {
    return res.status(400).json({
      message: 'Invalid input data.',
      errors: result.error.issues,
    });
  }

  const { slug, name } = result.data;

  const category = db.prepare(`
    SELECT id FROM categories
    WHERE id = ?
  `).get(id.data);

  if (!category) {
    return res.status(404).json({
      message: 'Category not found.',
    });
  }

  if (slug) {
    const existing = db.prepare(`
      SELECT id FROM categories
      WHERE slug = ? AND id != ?
    `).get(slug, id.data);

    if (existing) {
      return res.status(409).json({
        message: 'Category slug already exists.',
      });
    }
  }

  if (name) {
    const existing = db.prepare(`
      SELECT id FROM categories
      WHERE name = ? AND id != ?
    `).get(name, id.data);

    if (existing) {
      return res.status(409).json({
        message: 'Category name already exists.',
      });
    }
  }

  db.prepare(`
    UPDATE categories
    SET
      slug = COALESCE(?, slug),
      name = COALESCE(?, name)
    WHERE id = ?
  `).run(slug ?? null, name ?? null, id.data);

  return res.status(200).json({
    message: 'Category updated successfully.',
  });
});

// --- Delete Category ------------------------------------
router.delete('/category/:id', (req, res) => {
  const id = z.coerce.number().int().positive().safeParse(req.params.id);

  if (!id.success) {
    return res.status(400).json({ message: 'Invalid category ID.' });
  }

  const category = db.prepare(`
    SELECT id FROM categories
    WHERE id = ?
  `).get(id.data);

  if (!category) {
    return res.status(404).json({
      message: 'Category not found.',
    });
  }

  try {
    db.exec('BEGIN');

    db.prepare(`
      DELETE FROM product_categories
      WHERE category_id = ?
    `).run(id.data);

    db.prepare(`
      DELETE FROM categories
      WHERE id = ?
    `).run(id.data);

    db.exec('COMMIT');
  } catch (error) {
    try {
      db.exec('ROLLBACK');
    } catch (rollbackError) {
      console.error('Rollback failed:', rollbackError);
    }

    return res.status(500).json({
      message: 'Could not delete category.',
    });
  }

  return res.status(200).json({
    message: 'Category deleted successfully.',
  });
});

// --- Get Product ----------------------------------------
router.get('/product/:id', (req, res) => {
  const result = schema.id.safeParse(req.params.id);

  if (!result.success) {
    return res.status(400).json({ message: 'Invalid product ID.' });
  }

  const { id } = result.data;

  const product = db.prepare(`
    SELECT id, slug, name, description, price, image, is_available, updated_at
    FROM products
    WHERE id = ?
  `).get(id);

  if (!product) {
    return res.status(404).json({
      message: 'Product not found.',
    });
  }

  const categories = db.prepare(`
    SELECT
      categories.id,
      categories.slug,
      categories.name
    FROM product_categories
    INNER JOIN categories
    ON categories.id = product_categories.category_id
    WHERE product_categories.product_id = ?
  `).all(id);

  product.categories = categories.map(category => ({
    id: category.id,
    slug: category.slug,
    name: category.name,
  }));

  return res.status(200).json({ product });
});

// --- Create Product -------------------------------------
router.post('/product', uploadProductImage, (req, res) => {
  const result = schema.createProduct.safeParse(req.body);

  if (!result.success) {
    removeUploadedImage(req);

    return res.status(400).json({
      message: 'Invalid input data.',
      errors: result.error.issues,
    });
  }

  const { slug, name, description, price, categories } = result.data;

  const existing = db.prepare(`
    SELECT id FROM products
    WHERE slug = ? OR name = ?
  `).get(slug, name);

  if (existing) {
    removeUploadedImage(req);

    return res.status(409).json({ message: 'Product slug or name already exists.' });
  }

  const placeholders = categories.map(() => '?').join(', ');

  const existingCategories = db.prepare(`
    SELECT id, slug FROM categories
    WHERE slug IN (${placeholders})
  `).all(...categories);

  if (existingCategories.length !== categories.length) {
    removeUploadedImage(req);
    return res.status(400).json({ message: 'One or more categories do not exist.' });
  }

  const categoryIds = existingCategories.map(category => category.id);

  try {
    db.exec('BEGIN');

    const product = db.prepare(`
      INSERT INTO products (slug, name, description, price, image)
      VALUES (?, ?, ?, ?, ?)
    `).run(
      slug,
      name,
      description,
      price,
      req.file?.filename ?? null
    );

    const productId = Number(product.lastInsertRowid);

    const insertCategory = db.prepare(`
      INSERT INTO product_categories (product_id, category_id)
      VALUES (?, ?)
    `);

    for (const categoryId of categoryIds) {
      insertCategory.run(productId, categoryId);
    }

    db.exec('COMMIT');

    return res.status(201).json({
      message: 'Product created successfully.',
      id: productId,
    });
  } catch (error) {
    try {
      db.exec('ROLLBACK');
    } catch (rollbackError) {
      console.error('Rollback failed:', rollbackError);
    }

    removeUploadedImage(req);

    return res.status(500).json({
      message: 'Could not create product.',
    });
  }
});

// --- Update Product -------------------------------------
router.patch('/product/:id', uploadProductImage, (req, res) => {
  const id = z.coerce.number().int().positive().safeParse(req.params.id);

  if (!id.success) {
    removeUploadedImage(req);

    return res.status(400).json({ message: 'Invalid product ID.' });
  }

  const product = db.prepare(`
    SELECT * FROM products
    WHERE id = ?
  `).get(id.data);

  if (!product) {
    removeUploadedImage(req);

    return res.status(404).json({ message: 'Product not found.' });
  }

  const body = req.body ?? {};
  let data = {};

  if (Object.keys(body).length > 0) {
    const result = schema.updateProduct.safeParse(body);

    if (!result.success) {
      removeUploadedImage(req);

      return res.status(400).json({
        message: 'Invalid input data.',
        errors: result.error.issues,
      });
    }

    data = result.data;
  } else if (!req.file) {
    return res.status(400).json({ message: 'At least one field or image must be provided.' });
  }

  const { slug, name, description, price, categories } = data;

  if (slug) {
    const existing = db.prepare(`
      SELECT id FROM products
      WHERE slug = ? AND id != ?
    `).get(slug, id.data);

    if (existing) {
      removeUploadedImage(req);

      return res.status(409).json({ message: 'Product slug already exists.' });
    }
  }

  if (name) {
    const existing = db.prepare(`
      SELECT id FROM products
      WHERE name = ? AND id != ?
    `).get(name, id.data);

    if (existing) {
      removeUploadedImage(req);

      return res.status(409).json({ message: 'Product name already exists.' });
    }
  }

  let categoryIds;

  if (categories) {
    const placeholders = categories.map(() => '?').join(', ');

    const existingCategories = db.prepare(`
      SELECT id, slug FROM categories
      WHERE slug IN (${placeholders})
    `).all(...categories);

    if (existingCategories.length !== categories.length) {
      removeUploadedImage(req);

      return res.status(400).json({
        message: 'One or more categories do not exist.',
      });
    }

    categoryIds = existingCategories.map(category => category.id);
  }

  const image = req.file?.filename ?? product.image;

  try {
    db.exec('BEGIN');

    db.prepare(`
      UPDATE products
      SET
        slug = COALESCE(?, slug),
        name = COALESCE(?, name),
        description = COALESCE(?, description),
        price = COALESCE(?, price),
        image = ?
      WHERE id = ?
    `).run(
      slug ?? null,
      name ?? null,
      description ?? null,
      price ?? null,
      image,
      id.data
    );

    if (categories) {
      db.prepare(`
        DELETE FROM product_categories
        WHERE product_id = ?
      `).run(id.data);

      const insertCategory = db.prepare(`
        INSERT INTO product_categories (product_id, category_id)
        VALUES (?, ?)
      `);

      for (const categoryId of categoryIds) {
        insertCategory.run(id.data, categoryId);
      }
    }

    db.exec('COMMIT');
  } catch (error) {
    try {
      db.exec('ROLLBACK');
    } catch (rollbackError) {
      console.error('Rollback failed:', rollbackError);
    }

    removeUploadedImage(req);

    return res.status(500).json({
      message: 'Could not update product.',
    });
  }

  if (req.file && product.image) {
    const oldImagePath = path.resolve(
      import.meta.dirname,
      '../../upload/images/products',
      path.basename(product.image)
    );

    try {
      fs.unlinkSync(oldImagePath);
    } catch (error) {
      console.error('Could not delete old image:', error);
    }
  }

  return res.status(200).json({ message: 'Product updated successfully.' });
});

// --- Delete Product -------------------------------------
router.delete('/product/:id', (req, res) => {
  const id = z.coerce.number().int().positive().safeParse(req.params.id);

  if (!id.success) {
    return res.status(400).json({ message: 'Invalid product ID.' });
  }

  const product = db.prepare(`
    SELECT * FROM products
    WHERE id = ?
  `).get(id.data);

  if (!product) {
    return res.status(404).json({ message: 'Product not found.' });
  }

  try {
    db.exec('BEGIN');

    db.prepare(`
      DELETE FROM product_categories
      WHERE product_id = ?
    `).run(id.data);

    db.prepare(`
      DELETE FROM products
      WHERE id = ?
    `).run(id.data);

    db.exec('COMMIT');
  } catch (error) {
    try {
      db.exec('ROLLBACK');
    } catch (rollbackError) {
      console.error('Rollback failed:', rollbackError);
    }

    return res.status(500).json({ message: 'Could not delete product.' });
  }

  if (product.image) {
    const imagePath = path.resolve(
      import.meta.dirname,
      '../../upload/images/products',
      path.basename(product.image)
    );

    try {
      fs.unlinkSync(imagePath);
    } catch (error) {
      console.error('Could not delete product image:', error);
    }
  }

  return res.status(200).json({ message: 'Product deleted successfully.' });
});

export default router;
