// routes/productRoutes.js
import express from "express";
import {
  getProducts,
  getProduct,
  createProduct,
  deleteProduct,
  updateProduct,
} from "../controllers/productController.js";
import { handleProductImageUpload } from "../middleware/upload.js";
import { requireAdmin } from "../middleware/authMiddleware.js";

const router = express.Router();

router.get("/", getProducts);
router.get("/:id", getProduct);
// requireAdmin runs before the upload so anonymous users can't push files to storage.
router.post("/", requireAdmin, handleProductImageUpload, createProduct);
router.put("/:id", requireAdmin, handleProductImageUpload, updateProduct);
router.delete("/:id", requireAdmin, deleteProduct);

export default router;
