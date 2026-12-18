const express = require("express");
const controller = require("../controller/userController");
const { authorizeRoles, ownProfileOrAdmin, protect } = require("../middleware/authMiddleware");

const router = express.Router();
router.get("/", protect, authorizeRoles("ADMIN"), controller.list);
router.route("/:id")
  .get(protect, ownProfileOrAdmin, controller.get)
  .patch(protect, ownProfileOrAdmin, controller.update)
  .delete(protect, authorizeRoles("ADMIN"), controller.remove);

module.exports = router;
