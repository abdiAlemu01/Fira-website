import crypto from "node:crypto";

// Stateless signed session tokens (HMAC-SHA256), built on Node's crypto so no
// extra dependency is needed. Format: base64url(payload).base64url(signature)

const TOKEN_TTL_SECONDS = 60 * 60 * 24 * 30; // 30 days

const resolveSecret = () => {
  if (process.env.AUTH_SECRET) return process.env.AUTH_SECRET;

  if (process.env.NODE_ENV === "production") {
    // Fallback so an existing deployment keeps working until AUTH_SECRET is set:
    // derive a stable server-only secret from the database password.
    if (process.env.PGPASSWORD) {
      console.warn("⚠ AUTH_SECRET is not set; deriving one from server secrets. Set AUTH_SECRET explicitly.");
      return crypto.createHash("sha256").update(`fira-auth:${process.env.PGPASSWORD}`).digest("hex");
    }
    throw new Error("AUTH_SECRET must be set in production");
  }

  return "fira-dev-only-insecure-secret";
};

const SECRET = resolveSecret();

const sign = (data) => crypto.createHmac("sha256", SECRET).update(data).digest("base64url");

export const createToken = (user) => {
  const payload = {
    sub: user.id,
    role: user.role,
    exp: Math.floor(Date.now() / 1000) + TOKEN_TTL_SECONDS,
  };
  const encoded = Buffer.from(JSON.stringify(payload)).toString("base64url");
  return `${encoded}.${sign(encoded)}`;
};

// Returns the payload when the token is authentic and unexpired, otherwise null.
export const verifyToken = (token) => {
  if (typeof token !== "string") return null;
  const [encoded, signature] = token.split(".");
  if (!encoded || !signature) return null;

  const expected = Buffer.from(sign(encoded));
  const received = Buffer.from(signature);
  if (expected.length !== received.length || !crypto.timingSafeEqual(expected, received)) {
    return null;
  }

  try {
    const payload = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8"));
    if (!Number.isInteger(payload.sub) || payload.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }
    return payload;
  } catch {
    return null;
  }
};
