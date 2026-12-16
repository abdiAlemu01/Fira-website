import express from "express";
import { getCurrentUser, loginUser, registerCustomer } from "../controllers/authController.js";
import { requireAuth } from "../middleware/authMiddleware.js";

const router = express.Router();

router.post("/register-customer", registerCustomer);
router.post("/login", loginUser);
router.get("/me", requireAuth, getCurrentUser);

export default router;
