import { sql } from "../config/db.js";

// Only whitelisted ORDER BY clauses ever reach sql.unsafe().
const SORT_CLAUSES = {
  newest: "p.created_at DESC, p.id DESC",
  oldest: "p.created_at ASC, p.id ASC",
  "price-low": "p.price ASC, p.id DESC",
  "price-high": "p.price DESC, p.id DESC",
  name: "LOWER(p.name) ASC, p.id ASC",
};

export const resolveSort = (sort) => (SORT_CLAUSES[sort] ? sort : "newest");

const toProduct = (row) => {
  const { total_count, gallery, ...product } = row;
  const extraImages = Array.isArray(gallery) ? gallery : [];
  return {
    ...product,
    description: product.description || "",
    images: [product.image, ...extraImages].filter(Boolean),
  };
};

export const listProducts = async ({ search, sort, limit, offset }) => {
  const pattern = search ? `%${search.replace(/[%_\\]/g, "\\$&")}%` : null;
  const orderBy = sql.unsafe(SORT_CLAUSES[resolveSort(sort)]);

  const rows = await sql`
    SELECT p.id, p.name, p.price, p.image, p.description, p.created_at,
           (COUNT(*) OVER ())::int AS total_count
    FROM products p
    WHERE (${pattern}::text IS NULL OR p.name ILIKE ${pattern} OR p.description ILIKE ${pattern})
    ORDER BY ${orderBy}
    LIMIT ${limit} OFFSET ${offset}
  `;

  return {
    products: rows.map(toProduct),
    total: rows[0]?.total_count ?? 0,
  };
};

export const findProductById = async (id) => {
  const rows = await sql`
    SELECT p.id, p.name, p.price, p.image, p.description, p.created_at,
           COALESCE(
             (SELECT json_agg(pi.url ORDER BY pi.position, pi.id)
              FROM product_images pi WHERE pi.product_id = p.id),
             '[]'::json
           ) AS gallery
    FROM products p
    WHERE p.id = ${id}
    LIMIT 1
  `;
  return rows[0] ? toProduct(rows[0]) : null;
};

export const insertProduct = async ({ name, price, description, image, galleryImages }) => {
  const rows = await sql`
    INSERT INTO products (name, price, description, image)
    VALUES (${name}, ${price}, ${description}, ${image})
    RETURNING id
  `;
  const productId = rows[0].id;

  if (galleryImages.length > 0) {
    await addGalleryImages(productId, galleryImages);
  }

  return findProductById(productId);
};

export const addGalleryImages = async (productId, urls) => {
  if (urls.length === 0) return;
  await sql`
    INSERT INTO product_images (product_id, url, position)
    SELECT ${productId}::int, u.url,
           COALESCE((SELECT MAX(position) FROM product_images WHERE product_id = ${productId}), -1) + u.ord
    FROM unnest(${urls}::text[]) WITH ORDINALITY AS u(url, ord)
  `;
};

export const removeGalleryImages = async (productId, urls) => {
  if (urls.length === 0) return;
  await sql`
    DELETE FROM product_images
    WHERE product_id = ${productId} AND url = ANY(${urls}::text[])
  `;
};

export const countGalleryImages = async (productId) => {
  const rows = await sql`
    SELECT COUNT(*)::int AS count FROM product_images WHERE product_id = ${productId}
  `;
  return rows[0].count;
};

export const updateProductRow = async (id, { name, price, description, image }) => {
  const rows = await sql`
    UPDATE products
    SET name = ${name},
        price = ${price},
        description = ${description},
        image = COALESCE(${image}, image)
    WHERE id = ${id}
    RETURNING id
  `;
  return rows.length > 0;
};

export const deleteProductRow = async (id) => {
  const rows = await sql`DELETE FROM products WHERE id = ${id} RETURNING id, name`;
  return rows[0] || null;
};

export const listCustomerPhones = () => sql`
  SELECT phone_number FROM users WHERE role = 'customer'
`;
