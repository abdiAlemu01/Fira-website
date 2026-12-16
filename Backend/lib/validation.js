import { badRequest } from "./http.js";

// Small, dependency-free validators. Each returns the cleaned value or throws a 400.

export const parseId = (value, label = "id") => {
  const id = Number(value);
  if (!Number.isInteger(id) || id <= 0) {
    throw badRequest(`Invalid ${label}`);
  }
  return id;
};

export const parseOptionalId = (value, label = "id") =>
  value === undefined || value === null || value === "" ? null : parseId(value, label);

export const requireText = (value, label, { max = 255, min = 1 } = {}) => {
  const text = typeof value === "string" ? value.trim() : "";
  if (text.length === 0) {
    throw badRequest(`${label} is required`);
  }
  if (text.length < min) {
    throw badRequest(`${label} must be at least ${min} characters`);
  }
  if (text.length > max) {
    throw badRequest(`${label} must be at most ${max} characters`);
  }
  return text;
};

export const optionalText = (value, label, { max = 2000 } = {}) => {
  if (value === undefined || value === null) return "";
  const text = String(value).trim();
  if (text.length > max) {
    throw badRequest(`${label} must be at most ${max} characters`);
  }
  return text;
};

export const parsePrice = (value, { required = true } = {}) => {
  if (value === undefined || value === null || value === "") {
    if (required) throw badRequest("Price is required");
    return 0;
  }
  const price = Number(value);
  if (!Number.isFinite(price) || price < 0 || price > 99_999_999) {
    throw badRequest("Price must be a number of 0 or more");
  }
  return Math.round(price * 100) / 100;
};

export const parseQuantity = (value) => {
  const quantity = value === undefined || value === null || value === "" ? 1 : Number(value);
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > 1000) {
    throw badRequest("Quantity must be a whole number between 1 and 1000");
  }
  return quantity;
};

// Phone numbers are stored as typed (trimmed) to stay compatible with existing
// accounts; we only check that the value looks like a phone number.
export const parsePhone = (value) => {
  const phone = requireText(value, "Phone number", { max: 30 });
  const digits = phone.replace(/\D/g, "");
  if (!/^\+?[\d\s()-]+$/.test(phone) || digits.length < 9 || digits.length > 15) {
    throw badRequest("Please enter a valid phone number");
  }
  return phone;
};

export const parsePagination = (query, { defaultLimit = 24, maxLimit = 100 } = {}) => {
  const page = Math.max(1, Number.parseInt(query.page, 10) || 1);
  const limit = Math.min(maxLimit, Math.max(1, Number.parseInt(query.limit, 10) || defaultLimit));
  return { page, limit, offset: (page - 1) * limit };
};
