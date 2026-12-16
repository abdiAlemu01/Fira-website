import { sql } from "../config/db.js";

export const ORDER_STATUSES = ["Placed", "Accepted", "Rejected"];
// Window in which an identical order from the same customer is treated as an
// accidental double submission.
const DUPLICATE_WINDOW_SECONDS = 30;

export const formatOrderRow = (row) => ({
  ...row,
  product_name: row.product_name || row.custom_product_name,
  is_custom: Boolean(row.is_custom),
});

export const findProductForOrder = async (productId) => {
  const rows = await sql`SELECT id, name, price, image FROM products WHERE id = ${productId} LIMIT 1`;
  return rows[0] || null;
};

// Orders from one customer are serialized with a transaction-scoped advisory
// lock, and each INSERT only happens when no identical "Placed" order exists
// from the last few seconds. Together they stop double clicks and parallel
// requests from creating duplicate orders. Returns null for a duplicate.
const ORDER_LOCK_NAMESPACE = 4201;

const lockCustomerOrders = (customerId) =>
  sql`SELECT pg_advisory_xact_lock(${ORDER_LOCK_NAMESPACE}::int, ${customerId}::int)::text AS locked`;

export const insertCatalogOrder = async ({ customerId, product, quantity }) => {
  const unitPrice = Number(product.price) || 0;
  const [, rows] = await sql.transaction([
    lockCustomerOrders(customerId),
    sql`
      INSERT INTO orders (customer_id, product_id, product_name, unit_price, quantity, status, total_amount, is_custom)
      SELECT ${customerId}::int, ${product.id}::int, ${product.name}::varchar, ${unitPrice}::numeric,
             ${quantity}::int, 'Placed', ${unitPrice * quantity}::numeric, FALSE
      WHERE NOT EXISTS (
        SELECT 1 FROM orders
        WHERE customer_id = ${customerId}::int
          AND status = 'Placed'
          AND product_id = ${product.id}::int
          AND created_at > CURRENT_TIMESTAMP - make_interval(secs => ${DUPLICATE_WINDOW_SECONDS})
      )
      RETURNING id, customer_id, product_id, product_name, unit_price, quantity, status,
                total_amount, is_custom, created_at
    `,
  ]);
  return rows[0] ? formatOrderRow({ ...rows[0], product_image: product.image }) : null;
};

export const insertCustomOrder = async ({ customerId, customProductName, quantity }) => {
  const [, rows] = await sql.transaction([
    lockCustomerOrders(customerId),
    sql`
      INSERT INTO orders (customer_id, product_id, custom_product_name, product_name, is_custom, quantity, status, total_amount)
      SELECT ${customerId}::int, NULL, ${customProductName}::varchar, ${customProductName}::varchar, TRUE,
             ${quantity}::int, 'Placed', 0
      WHERE NOT EXISTS (
        SELECT 1 FROM orders
        WHERE customer_id = ${customerId}::int
          AND status = 'Placed'
          AND is_custom
          AND LOWER(custom_product_name) = LOWER(${customProductName}::varchar)
          AND created_at > CURRENT_TIMESTAMP - make_interval(secs => ${DUPLICATE_WINDOW_SECONDS})
      )
      RETURNING id, customer_id, product_id, custom_product_name, product_name, is_custom,
                quantity, status, total_amount, created_at
    `,
  ]);
  return rows[0] ? formatOrderRow({ ...rows[0], product_image: null }) : null;
};

export const listOrdersForAdmin = async ({ status }) => {
  const rows = await sql`
    SELECT
      o.id, o.quantity, o.status, o.total_amount, o.unit_price, o.created_at,
      o.is_custom, o.custom_product_name, o.rejection_reason, o.reviewed_at,
      o.product_id,
      COALESCE(o.product_name, p.name, o.custom_product_name) AS product_name,
      p.image AS product_image,
      u.id AS customer_id,
      u.full_name AS customer_name,
      u.phone_number AS customer_phone
    FROM orders o
    LEFT JOIN products p ON p.id = o.product_id
    JOIN users u ON u.id = o.customer_id
    WHERE (${status}::text IS NULL OR o.status = ${status})
    ORDER BY o.created_at DESC
  `;
  return rows.map(formatOrderRow);
};

export const listOrdersForCustomer = async (customerId) => {
  const rows = await sql`
    SELECT
      o.id, o.quantity, o.status, o.total_amount, o.unit_price, o.created_at,
      o.is_custom, o.custom_product_name, o.rejection_reason, o.reviewed_at,
      o.product_id,
      COALESCE(o.product_name, p.name, o.custom_product_name) AS product_name,
      p.image AS product_image
    FROM orders o
    LEFT JOIN products p ON p.id = o.product_id
    WHERE o.customer_id = ${customerId}
    ORDER BY o.created_at DESC
  `;
  return rows.map(formatOrderRow);
};

export const findOrder = async (id) => {
  const rows = await sql`
    SELECT o.id, o.customer_id, o.status,
           COALESCE(o.product_name, p.name, o.custom_product_name) AS product_name
    FROM orders o
    LEFT JOIN products p ON p.id = o.product_id
    WHERE o.id = ${id}
    LIMIT 1
  `;
  return rows[0] || null;
};

// Conditional update: only succeeds while the order is still "Placed", so two
// admins reviewing at the same time can't both change it.
export const reviewOrder = async ({ id, status, rejectionReason, reviewerId }) => {
  const rows = await sql`
    UPDATE orders
    SET status = ${status},
        rejection_reason = ${rejectionReason},
        reviewed_at = CURRENT_TIMESTAMP,
        reviewed_by = ${reviewerId}
    WHERE id = ${id} AND status = 'Placed'
    RETURNING id, customer_id, quantity, status, rejection_reason, reviewed_at,
              is_custom, custom_product_name, product_name
  `;
  return rows[0] ? formatOrderRow(rows[0]) : null;
};

export const deleteOrderRow = async (id) => {
  const rows = await sql`DELETE FROM orders WHERE id = ${id} RETURNING id`;
  return rows[0] || null;
};
