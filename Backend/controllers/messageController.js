// Contact-form messages (public "Contact us" form). Private customer ↔ admin
// conversations live in chatController.
import { sql } from "../config/db.js";
import { notFound, sendSuccess } from "../lib/http.js";
import { parseId, parsePhone, requireText } from "../lib/validation.js";
import { notifyAdmins, notifySafely } from "../lib/notificationHelper.js";

export const sendMessage = async (req, res) => {
  const name = requireText(req.body.name, "Name", { max: 255 });
  const phone = parsePhone(req.body.phone);
  const message = requireText(req.body.message, "Message", { max: 2000 });

  const rows = await sql`
    INSERT INTO contact_messages (name, phone, message)
    VALUES (${name}, ${phone}, ${message})
    RETURNING id, name, phone, message, created_at
  `;

  await notifySafely(() =>
    notifyAdmins({
      type: "contact_message",
      title: `Ergaa qunnamtii: ${name}`,
      body: message.slice(0, 120),
    })
  );

  sendSuccess(res, rows[0], { status: 201 });
};

export const getMessages = async (_req, res) => {
  const messages = await sql`
    SELECT id, name, phone, message, created_at
    FROM contact_messages
    ORDER BY created_at DESC
    LIMIT 200
  `;
  sendSuccess(res, messages);
};

export const deleteMessage = async (req, res) => {
  const id = parseId(req.params.id, "message id");
  const rows = await sql`DELETE FROM contact_messages WHERE id = ${id} RETURNING id`;
  if (rows.length === 0) throw notFound("Message not found");
  sendSuccess(res, { id });
};
