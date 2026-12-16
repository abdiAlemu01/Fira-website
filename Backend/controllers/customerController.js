import { sql } from "../config/db.js";
import { sendSMS } from "../lib/smsService.js";
import { notFound, sendSuccess } from "../lib/http.js";
import { optionalText, requireText } from "../lib/validation.js";

export const getAllCustomers = async (_req, res) => {
  // One aggregate join instead of a per-customer order count query.
  const customers = await sql`
    SELECT u.id, u.full_name, u.phone_number, u.role, u.created_at,
           COUNT(o.id)::int AS total_orders,
           COUNT(o.id) FILTER (WHERE o.status = 'Placed')::int AS pending_orders,
           MAX(o.created_at) AS last_order_at
    FROM users u
    LEFT JOIN orders o ON o.customer_id = u.id
    WHERE u.role = 'customer'
    GROUP BY u.id
    ORDER BY u.created_at DESC
  `;
  sendSuccess(res, customers);
};

const findCustomerByPhone = async (phoneNumber) => {
  const rows = await sql`
    SELECT id, full_name, phone_number, role, created_at
    FROM users
    WHERE phone_number = ${phoneNumber} AND role = 'customer'
    LIMIT 1
  `;
  return rows[0] || null;
};

export const getCustomerByPhone = async (req, res) => {
  const phoneNumber = requireText(req.query.phoneNumber, "Phone number", { max: 30 });
  const customer = await findCustomerByPhone(phoneNumber);
  if (!customer) throw notFound("Customer not found");

  const [promotions, orderSummary] = await Promise.all([
    sql`
      SELECT id, title, message, discount_percent, created_at
      FROM promotions
      WHERE phone_number = ${phoneNumber}
      ORDER BY created_at DESC
    `,
    sql`SELECT COUNT(*)::int AS total_orders FROM orders WHERE customer_id = ${customer.id}`,
  ]);

  sendSuccess(res, {
    customer,
    promotions,
    totalOrders: orderSummary[0]?.total_orders || 0,
  });
};

export const createPromotion = async (req, res) => {
  const phoneNumber = requireText(req.body.phoneNumber, "Phone number", { max: 30 });
  const title = requireText(req.body.title, "Promotion title", { max: 255 });
  const message = optionalText(req.body.message, "Message", { max: 1000 });
  const discountPercent = Math.min(100, Math.max(0, Number(req.body.discountPercent) || 0));

  const customer = await findCustomerByPhone(phoneNumber);
  if (!customer) throw notFound("Customer not found for this phone number");

  const promotions = await sql`
    INSERT INTO promotions (customer_id, phone_number, title, message, discount_percent, created_by)
    VALUES (${customer.id}, ${customer.phone_number}, ${title}, ${message}, ${discountPercent}, ${req.currentUser.id})
    RETURNING id, customer_id, phone_number, title, message, discount_percent, created_at
  `;

  const smsMessage = `🎉 ${title}\n\n${message}\n${discountPercent ? `Discount: ${discountPercent}%` : ""}\n\nThank you for being our valued customer!`;
  sendSMS(customer.phone_number, smsMessage).catch((error) =>
    console.error("Promotion SMS failed:", error.message)
  );

  sendSuccess(res, promotions[0], { status: 201 });
};
