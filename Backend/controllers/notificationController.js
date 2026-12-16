import { sql } from "../config/db.js";
import { notFound, sendSuccess } from "../lib/http.js";
import { parseId } from "../lib/validation.js";

export const getNotifications = async (req, res) => {
  const userId = req.currentUser.id;

  const [notifications, unread] = await Promise.all([
    sql`
      SELECT id, type, title, body, order_id, read_at, created_at
      FROM notifications
      WHERE user_id = ${userId}
      ORDER BY created_at DESC
      LIMIT 50
    `,
    sql`
      SELECT COUNT(*)::int AS count
      FROM notifications
      WHERE user_id = ${userId} AND read_at IS NULL
    `,
  ]);

  sendSuccess(res, notifications, { unreadCount: unread[0]?.count || 0 });
};

export const markNotificationRead = async (req, res) => {
  const id = parseId(req.params.id, "notification id");

  const rows = await sql`
    UPDATE notifications
    SET read_at = COALESCE(read_at, CURRENT_TIMESTAMP)
    WHERE id = ${id} AND user_id = ${req.currentUser.id}
    RETURNING id, read_at
  `;

  if (rows.length === 0) throw notFound("Notification not found");
  sendSuccess(res, rows[0]);
};

export const markAllNotificationsRead = async (req, res) => {
  await sql`
    UPDATE notifications
    SET read_at = CURRENT_TIMESTAMP
    WHERE user_id = ${req.currentUser.id} AND read_at IS NULL
  `;
  sendSuccess(res, null);
};
