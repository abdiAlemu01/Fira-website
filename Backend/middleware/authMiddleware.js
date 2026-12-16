import { sql } from "../config/db.js";
import { verifyToken } from "../lib/authToken.js";

const extractBearerToken = (req) => {
  const header = req.header("authorization") || "";
  const [scheme, token] = header.split(" ");
  return scheme?.toLowerCase() === "bearer" && token ? token : null;
};

// Resolves the signed session token (if any) to the current user.
// Unauthenticated requests continue with req.currentUser = null.
export const attachCurrentUser = async (req, _res, next) => {
  req.currentUser = null;

  const payload = verifyToken(extractBearerToken(req));
  if (!payload) return next();

  try {
    // Load from the database so role changes / deleted accounts take effect immediately.
    const users = await sql`
      SELECT id, full_name, phone_number, role, created_at
      FROM users
      WHERE id = ${payload.sub}
      LIMIT 1
    `;
    req.currentUser = users[0] || null;
    next();
  } catch (error) {
    next(error);
  }
};

const deny = (res, status, message) => res.status(status).json({ success: false, message });

export const requireAuth = (req, res, next) => {
  if (!req.currentUser) return deny(res, 401, "Authentication required");
  next();
};

export const requireAdmin = (req, res, next) => {
  if (!req.currentUser) return deny(res, 401, "Authentication required");
  if (req.currentUser.role !== "admin") return deny(res, 403, "Admin access required");
  next();
};

export const requireCustomer = (req, res, next) => {
  if (!req.currentUser) return deny(res, 401, "Authentication required");
  if (req.currentUser.role !== "customer") return deny(res, 403, "Only customers can do this");
  next();
};
