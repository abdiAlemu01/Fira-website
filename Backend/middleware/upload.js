import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import multer from "multer";
import { v2 as cloudinary } from "cloudinary";
import { CloudinaryStorage } from "multer-storage-cloudinary";
import dotenv from "dotenv";
dotenv.config();

const CLOUD_NAME = process.env.CLOUDINARY_CLOUD_NAME;
const API_KEY = process.env.CLOUDINARY_API_KEY;
const API_SECRET = process.env.CLOUDINARY_API_SECRET;

export const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB
export const MAX_GALLERY_IMAGES = 6;
const ALLOWED_MIME_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];

const isPlaceholder = (value, placeholder) => !value || value === placeholder;
const missingVars = [
  isPlaceholder(CLOUD_NAME, "your_cloud_name") && "CLOUDINARY_CLOUD_NAME",
  isPlaceholder(API_KEY, "your_api_key") && "CLOUDINARY_API_KEY",
  isPlaceholder(API_SECRET, "your_api_secret") && "CLOUDINARY_API_SECRET",
].filter(Boolean);

export const isCloudinaryConfigured = missingVars.length === 0;

// Outside production, fall back to local disk storage so image uploads can be
// developed and tested without a Cloudinary account (served from /uploads).
export const LOCAL_UPLOAD_DIR = path.resolve("uploads");
export const usesLocalUploads = !isCloudinaryConfigured && process.env.NODE_ENV !== "production";

let storage;

if (isCloudinaryConfigured) {
  cloudinary.config({ cloud_name: CLOUD_NAME, api_key: API_KEY, api_secret: API_SECRET });

  storage = new CloudinaryStorage({
    cloudinary,
    params: {
      folder: "products",
      allowed_formats: ["jpg", "jpeg", "png", "gif", "webp"],
      transformation: [{ width: 1600, height: 1600, crop: "limit", quality: "auto" }],
    },
  });
} else {
  console.error("─────────────────────────────────────────────────────────");
  console.error("⚠  CLOUDINARY NOT CONFIGURED. Missing / placeholder values:");
  missingVars.forEach((v) => console.error(`     • ${v}`));
  console.error(
    usesLocalUploads
      ? "   Development mode: images will be stored locally in Backend/uploads/."
      : "   Production mode: image uploads will fail until these are set."
  );
  console.error("─────────────────────────────────────────────────────────");

  if (usesLocalUploads) {
    fs.mkdirSync(LOCAL_UPLOAD_DIR, { recursive: true });
    storage = multer.diskStorage({
      destination: LOCAL_UPLOAD_DIR,
      filename: (_req, file, cb) => {
        const ext = path.extname(file.originalname).toLowerCase() || ".jpg";
        cb(null, `${Date.now()}-${crypto.randomBytes(6).toString("hex")}${ext}`);
      },
    });
  } else {
    storage = multer.memoryStorage();
  }
}

const fileFilter = (_req, file, cb) => {
  if (ALLOWED_MIME_TYPES.includes(file.mimetype)) return cb(null, true);
  cb(new Error("Only image files (JPG, PNG, WEBP, GIF) are allowed"));
};

const upload = multer({
  storage,
  limits: { fileSize: MAX_IMAGE_BYTES, files: MAX_GALLERY_IMAGES + 1 },
  fileFilter,
});

// Public URL for an uploaded file: Cloudinary gives a CDN URL in file.path;
// local uploads are served by this API under /uploads/.
export const getUploadedFileUrl = (file) => {
  if (!file) return null;
  if (usesLocalUploads) return `/uploads/${file.filename}`;
  if (!isCloudinaryConfigured) {
    throw Object.assign(new Error("Image storage is not configured on the server"), { status: 503 });
  }
  return file.path;
};

const describeUploadError = (err) => {
  if (err instanceof multer.MulterError) {
    if (err.code === "LIMIT_FILE_SIZE") return "Each image must be 5 MB or smaller";
    if (err.code === "LIMIT_FILE_COUNT" || err.code === "LIMIT_UNEXPECTED_FILE") {
      return `You can upload one main image and up to ${MAX_GALLERY_IMAGES} extra images`;
    }
  }
  if (err?.http_code) return "Image upload service rejected the file. Please try again.";
  return err?.message || "Image upload failed";
};

// Accepts `image` (main image) and `images` (additional gallery images) and
// turns multer/Cloudinary errors into clean 400 JSON responses.
export const handleProductImageUpload = (req, res, next) => {
  upload.fields([
    { name: "image", maxCount: 1 },
    { name: "images", maxCount: MAX_GALLERY_IMAGES },
  ])(req, res, (err) => {
    if (err) {
      console.error("Upload error:", err?.message || err);
      return res.status(400).json({ success: false, message: describeUploadError(err) });
    }
    next();
  });
};

export default upload;
