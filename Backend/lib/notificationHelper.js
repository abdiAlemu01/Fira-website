import { sql } from "../config/db.js";

export const createNotification = async ({ userId, type, title, body = "", orderId = null }) => {
  const rows = await sql`
    INSERT INTO notifications (user_id, type, title, body, order_id)
    VALUES (${userId}, ${type}, ${title}, ${body}, ${orderId})
    RETURNING id, user_id, type, title, body, order_id, read_at, created_at
  `;
  return rows[0];
};

// One INSERT ... SELECT for every admin instead of one query per admin.
export const notifyAdmins = ({ type, title, body = "", orderId = null }) => sql`
  INSERT INTO notifications (user_id, type, title, body, order_id)
  SELECT id, ${type}::varchar, ${title}::varchar, ${body}::text, ${orderId}::int
  FROM users
  WHERE role = 'admin'
  RETURNING id
`;

// Notifications are a side effect: a failure must not fail the main action
// (e.g. the order was already saved), so log and continue.
export const notifySafely = async (promiseFactory) => {
  try {
    await promiseFactory();
  } catch (error) {
    console.error("Failed to create notification:", error.message);
  }
};
