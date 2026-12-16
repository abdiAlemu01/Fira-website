import bcrypt from "bcrypt";
import { sql } from "../config/db.js";
import { createToken } from "../lib/authToken.js";
import { badRequest, conflict, HttpError, sendSuccess } from "../lib/http.js";
import { parsePhone, requireText } from "../lib/validation.js";

const MIN_PASSWORD_LENGTH = 6;

const buildUsername = (fullName, phoneNumber) => {
  const normalizedName = fullName
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

  const normalizedPhone = phoneNumber.replace(/\D/g, "").slice(-4) || "user";
  return `${normalizedName || "customer"}-${normalizedPhone}`;
};

const toPublicUser = (user) => ({
  id: user.id,
  full_name: user.full_name,
  phone_number: user.phone_number,
  role: user.role,
  created_at: user.created_at,
});

const sendSession = (res, user, status = 200) =>
  sendSuccess(res, { user: toPublicUser(user), token: createToken(user) }, { status });

export const registerCustomer = async (req, res) => {
  const fullName = requireText(req.body.fullName, "Full name", { max: 255, min: 2 });
  const phoneNumber = parsePhone(req.body.phoneNumber);
  // Passwords are trimmed to stay consistent with how existing accounts were created.
  const password = typeof req.body.password === "string" ? req.body.password.trim() : "";

  if (password.length < MIN_PASSWORD_LENGTH) {
    throw badRequest(`Password must be at least ${MIN_PASSWORD_LENGTH} characters`);
  }

  const existingUser = await sql`
    SELECT id FROM users WHERE phone_number = ${phoneNumber} LIMIT 1
  `;
  if (existingUser.length > 0) {
    throw conflict("An account with this phone number already exists. Please sign in instead.");
  }

  const hashedPassword = await bcrypt.hash(password, 10);

  try {
    const createdUsers = await sql`
      INSERT INTO users (username, full_name, phone_number, password, role)
      VALUES (${buildUsername(fullName, phoneNumber)}, ${fullName}, ${phoneNumber}, ${hashedPassword}, 'customer')
      RETURNING id, full_name, phone_number, role, created_at
    `;
    sendSession(res, createdUsers[0], 201);
  } catch (error) {
    // Unique violation: another request registered the same phone in parallel.
    if (error.code === "23505") {
      throw conflict("An account with this phone number already exists. Please sign in instead.");
    }
    throw error;
  }
};

export const loginUser = async (req, res) => {
  const phoneNumber = typeof req.body.phoneNumber === "string" ? req.body.phoneNumber.trim() : "";
  const password = typeof req.body.password === "string" ? req.body.password.trim() : "";

  if (!phoneNumber || !password) {
    throw badRequest("Phone number and password are required");
  }

  const users = await sql`
    SELECT id, full_name, phone_number, password, role, created_at
    FROM users
    WHERE phone_number = ${phoneNumber}
    LIMIT 1
  `;
  const user = users[0];
  const isPasswordValid = user?.password ? await bcrypt.compare(password, user.password) : false;

  if (!isPasswordValid) {
    // One message for both cases so the form doesn't reveal which accounts exist.
    throw new HttpError(401, "Phone number or password is incorrect");
  }

  sendSession(res, user);
};

export const getCurrentUser = (req, res) => {
  sendSuccess(res, toPublicUser(req.currentUser));
};
