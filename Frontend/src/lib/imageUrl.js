import { API_BASE_URL } from "../api/client";

// Returns a usable URL for a stored image: Cloudinary/full URLs as-is, legacy
// or local-development relative paths (/uploads/...) against the API host.
export const resolveImageUrl = (imageField) => {
  if (!imageField || typeof imageField !== "string") return "";
  if (/^(https?:|blob:|data:)/.test(imageField)) return imageField;
  return `${API_BASE_URL}${imageField}`;
};

const CLOUDINARY_UPLOAD_SEGMENT = "/image/upload/";

// Ask Cloudinary for a resized, auto-format (WebP/AVIF) version so product
// cards don't download full-size originals. Other URLs are returned unchanged.
export const getOptimizedImageUrl = (imageField, width) => {
  const url = resolveImageUrl(imageField);
  if (!url.includes("res.cloudinary.com") || !url.includes(CLOUDINARY_UPLOAD_SEGMENT)) {
    return url;
  }
  return url.replace(
    CLOUDINARY_UPLOAD_SEGMENT,
    `${CLOUDINARY_UPLOAD_SEGMENT}c_limit,w_${width},f_auto,q_auto/`
  );
};

// srcSet for responsive images (only meaningful for Cloudinary URLs).
export const getImageSrcSet = (imageField, widths = [320, 480, 640, 960]) => {
  const url = resolveImageUrl(imageField);
  if (!url.includes("res.cloudinary.com")) return undefined;
  return widths.map((w) => `${getOptimizedImageUrl(imageField, w)} ${w}w`).join(", ");
};
