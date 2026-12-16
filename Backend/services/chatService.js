import { sql } from "../config/db.js";

const MESSAGE_HISTORY_LIMIT = 200;

// Atomic get-or-create (conversations.customer_id is UNIQUE).
export const getOrCreateConversation = async (customerId) => {
  const rows = await sql`
    INSERT INTO conversations (customer_id)
    VALUES (${customerId})
    ON CONFLICT (customer_id) DO UPDATE SET customer_id = EXCLUDED.customer_id
    RETURNING id, customer_id, updated_at
  `;
  return rows[0];
};

export const findConversation = async (id) => {
  const rows = await sql`SELECT id, customer_id FROM conversations WHERE id = ${id} LIMIT 1`;
  return rows[0] || null;
};

export const findCustomer = async (customerId) => {
  const rows = await sql`
    SELECT id, full_name, phone_number FROM users
    WHERE id = ${customerId} AND role = 'customer'
    LIMIT 1
  `;
  return rows[0] || null;
};

export const canAccessConversation = (user, conversation) =>
  user.role === "admin" || conversation.customer_id === user.id;

export const listConversationsForAdmin = (adminId) => sql`
  SELECT
    c.id, c.customer_id, c.updated_at,
    u.full_name AS customer_name,
    u.phone_number AS customer_phone,
    last.body AS last_message,
    last.created_at AS last_message_at,
    last.sender_id AS last_message_sender_id,
    (
      SELECT COUNT(*)::int FROM messages m
      WHERE m.conversation_id = c.id AND m.sender_id <> ${adminId} AND m.read_at IS NULL
    ) AS unread_count
  FROM conversations c
  JOIN users u ON u.id = c.customer_id
  LEFT JOIN LATERAL (
    SELECT body, created_at, sender_id FROM messages m
    WHERE m.conversation_id = c.id
    ORDER BY m.created_at DESC, m.id DESC
    LIMIT 1
  ) last ON TRUE
  ORDER BY COALESCE(last.created_at, c.updated_at) DESC
`;

// The customer's conversation (if one exists yet) with unread count. Listing
// never creates one, so customers who never chat don't clutter the admin inbox.
export const getConversationSummaryForCustomer = async (customerId) => {
  const rows = await sql`
    SELECT c.id, c.customer_id, c.updated_at,
      (SELECT COUNT(*)::int FROM messages m
       WHERE m.conversation_id = c.id
         AND m.sender_id <> ${customerId} AND m.read_at IS NULL) AS unread_count,
      (SELECT body FROM messages m WHERE m.conversation_id = c.id
       ORDER BY m.created_at DESC, m.id DESC LIMIT 1) AS last_message
    FROM conversations c
    WHERE c.customer_id = ${customerId}
    LIMIT 1
  `;
  return rows[0] || null;
};

export const listMessages = (conversationId) => sql`
  SELECT * FROM (
    SELECT m.id, m.body, m.order_id, m.read_at, m.created_at, m.sender_id,
           u.full_name AS sender_name, u.role AS sender_role
    FROM messages m
    JOIN users u ON u.id = m.sender_id
    WHERE m.conversation_id = ${conversationId}
    ORDER BY m.created_at DESC, m.id DESC
    LIMIT ${MESSAGE_HISTORY_LIMIT}
  ) recent
  ORDER BY created_at ASC, id ASC
`;

export const markConversationRead = (conversationId, readerId) => sql`
  UPDATE messages
  SET read_at = CURRENT_TIMESTAMP
  WHERE conversation_id = ${conversationId}
    AND sender_id <> ${readerId}
    AND read_at IS NULL
`;

// Only allow referencing an order that belongs to this conversation's customer.
export const isOrderOfCustomer = async (orderId, customerId) => {
  const rows = await sql`
    SELECT 1 FROM orders WHERE id = ${orderId} AND customer_id = ${customerId} LIMIT 1
  `;
  return rows.length > 0;
};

export const insertMessage = async ({ conversationId, senderId, body, orderId }) => {
  const [inserted] = await sql.transaction([
    sql`
      INSERT INTO messages (conversation_id, sender_id, body, order_id)
      VALUES (${conversationId}, ${senderId}, ${body}, ${orderId})
      RETURNING id, conversation_id, sender_id, body, order_id, read_at, created_at
    `,
    sql`UPDATE conversations SET updated_at = CURRENT_TIMESTAMP WHERE id = ${conversationId}`,
  ]);
  return inserted[0];
};
