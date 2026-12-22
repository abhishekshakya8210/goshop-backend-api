import express from "express";
import { register, Login, profile, logout } from "../controller/usercontroller.js";
import { verifyToken } from "../middleware/authmiddleware.js";

const router = express.Router();

router.post("/register", register);
router.post("/Login", Login);
router.get("/profile", verifyToken, profile);
router.post("/logout", verifyToken, logout);

export default router;

