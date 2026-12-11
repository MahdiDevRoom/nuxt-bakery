export const productFilters = ({ available, category, search }) => {
  const conditions = [];
  const params = [];

  if (available) {
    conditions.push('products.is_available = ?');
    params.push(1);
  }

  if (category.length > 0) {
    const placeholders = category.map(() => '?').join(', ');

    conditions.push(`
      products.id IN (
        SELECT product_id
        FROM product_categories
        INNER JOIN categories
        ON categories.id = product_categories.category_id
        WHERE categories.slug IN (${placeholders})
      )
    `);

    params.push(...category);
  }

  if (search) {
    conditions.push('products.name LIKE ?');
    params.push(`%${search}%`);
  }

  const where = conditions.length > 0
    ? `WHERE ${conditions.join(' AND ')}`
    : '';

  return { where, params };
};
