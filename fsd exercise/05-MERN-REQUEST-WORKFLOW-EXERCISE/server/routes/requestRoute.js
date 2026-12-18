const express = require("express");
const controller = require("../controller/requestController");
const { protect, requireRole } = require("../middleware/authMiddleware");

const router = express.Router();
router.post("/", protect, requireRole("USER"), controller.create);
router.get("/my", protect, requireRole("USER"), controller.mine);
router.get("/", protect, requireRole("ADMIN"), controller.list);
router.get("/:id", protect, controller.get);
router.patch("/:id", protect, controller.update);
router.patch("/:id/submit", protect, controller.submit);
router.delete("/:id", protect, controller.discard);
router.patch("/:id/cancel", protect, controller.cancel);
router.patch("/:id/status", protect, requireRole("ADMIN"), controller.decide);
module.exports = router;
