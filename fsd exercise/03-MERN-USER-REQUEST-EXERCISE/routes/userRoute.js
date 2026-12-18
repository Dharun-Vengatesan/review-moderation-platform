const express = require("express");
const controller = require("../controller/userController");
const { protect, requireRole } = require("../middleware/authMiddleware");

const router = express.Router();
router.use(protect, requireRole("ADMIN"));
router.get("/", controller.list);
router.get("/:id/requests", controller.getRequests);
router.get("/:id", controller.get);
router.delete("/:id", controller.remove);
module.exports = router;
