import { Router } from 'express';

import db from '../sql/db.js';
import * as schema from '../schema/index.js';
import { productFilters } from '../utils/product-filters.js';
import { z } from 'zod';

const router = Router();

// --- Products -------------------------------------------
router.get('/products', (req, res) => {
  // Validate Query
  const result = schema.productsQuery.safeParse(req.query);

  if (!result.success) {
    return res.status(400).json({
      message: 'Invalid query parameters.',
      error: result.error.issues,
    });
  }

  const { order, sort, page, limit } = result.data;

  // Build Filters 
  const { where, params } = productFilters(result.data);

  // Count Products 
  const total = db.prepare(`
    SELECT COUNT(*) AS total
    FROM products
    ${where}
  `).get(...params).total;

  // Pagination 
  const pages = Math.ceil(total / limit);

  if (page > pages && total > 0) {
    return res.status(404).json({
      message: 'Page not found.',
      total,
      pages,
      current: page,
    });
  }

  const offset = (page - 1) * limit;

  // Get Products
  const products = db.prepare(`
    SELECT
      products.id,
      products.slug,
      products.name,
      products.description,
      products.price,
      products.image,
      products.is_available,
      products.updated_at
    FROM products
    ${where}
    ORDER BY products.${order} ${sort.toUpperCase()}, products.id ASC
    LIMIT ? OFFSET ?
  `).all(...params, limit, offset);

  // Get Product Categories
  if (products.length > 0) {
    const placeholders = products.map(() => '?').join(', ');

    const categories = db.prepare(`
      SELECT
        product_categories.product_id,
        categories.slug,
        categories.name
      FROM product_categories
      INNER JOIN categories
      ON categories.id = product_categories.category_id
      WHERE product_categories.product_id IN (${placeholders})
    `).all(...products.map(product => product.id));

    // Build Categories Array
    for (const product of products) {
      product.categories = categories
        .filter(category => category.product_id === product.id)
        .map(category => ({
          slug: category.slug,
          name: category.name,
        }));
    }
  } else {
    for (const product of products) {
      product.categories = [];
    }
  }

  // Pagination Info
  const nextPage = page < pages ? page + 1 : null;
  const prevPage = page > 1 && page <= pages ? page - 1 : null;

  // Response
  return res.status(200).json({
    products,
    nextPage,
    prevPage,
    total,
    pages,
    current: page,
  });
});

// --- Products Count -------------------------------------
router.get('/products/count', (req, res) => {
  // Validate Query
  const result = schema.productsQuery.safeParse(req.query);

  if (!result.success) {
    return res.status(400).json({
      message: 'Invalid query parameters.',
      error: result.error.issues,
    });
  }

  // Build Filters
  const { where, params } = productFilters(result.data);

  // Count Products
  const total = db.prepare(`
    SELECT COUNT(*) AS total
    FROM products
    ${where}
  `).get(...params).total;

  // Response
  return res.status(200).json({
    total,
  });
});

// --- Product --------------------------------------------
router.get('/product/:slug', (req, res) => {
  const slugSchema = z.string().trim().min(1).max(100).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);

  const result = slugSchema.safeParse(req.params.slug);

  if (!result.success) {
    return res.status(400).json({
      message: 'Invalid product slug.',
    });
  }

  const { slug } = result.data;

  const product = db.prepare(`
    SELECT id, slug, name, description, price, image, is_available, updated_at
    FROM products
    WHERE slug = ?
  `).get(slug);

  if (!product) {
    return res.status(404).json({ message: 'Product not found.' });
  }

  const categories = db.prepare(`
    SELECT
      categories.slug,
      categories.name
    FROM product_categories
    INNER JOIN categories
    ON categories.id = product_categories.category_id
    WHERE product_categories.product_id = ?
  `).all(product.id);

  product.categories = categories.map(category => ({
    slug: category.slug,
    name: category.name,
  }));

  return res.status(200).json({ product });
});

// --- Categories -----------------------------------------
router.get('/categories', (_, res) => {
  const categories = db.prepare(`
    SELECT id, slug, name, updated_at
    FROM categories
    ORDER BY name ASC
  `).all();

  return res.status(200).json({ categories });
});

// --- Export ---------------------------------------------
export default router;
