import { LABELS } from "../constants/labels";

export const CURRENCY = "ETB";

const numberFormatter = new Intl.NumberFormat("en-US", {
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

export const hasPrice = (price) => Number(price) > 0;

// Products without a price (0) are "price on request" in this shop.
export const formatPrice = (price) =>
  hasPrice(price) ? `${numberFormatter.format(Number(price))} ${CURRENCY}` : LABELS.priceOnRequest;

const toDate = (value) => (value instanceof Date ? value : new Date(value));

export const isSameDay = (a, b) => toDate(a).toDateString() === toDate(b).toDateString();

export const formatTime = (value) =>
  toDate(value).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

export const formatDate = (value) =>
  toDate(value).toLocaleDateString([], { year: "numeric", month: "short", day: "numeric" });

export const formatDateTime = (value) => `${formatDate(value)}, ${formatTime(value)}`;

export const formatDayLabel = (value) => {
  const date = toDate(value);
  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);
  if (isSameDay(date, today)) return LABELS.today;
  if (isSameDay(date, yesterday)) return LABELS.yesterday;
  return formatDate(date);
};

// Compact time for lists: "14:05" today, otherwise a short date.
export const formatShortTimestamp = (value) =>
  isSameDay(value, new Date()) ? formatTime(value) : formatDate(value);
