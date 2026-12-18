const express = require("express");
const controller = require("../controller/userController");

const router = express.Router();

router.route("/").post(controller.create).get(controller.list);
router.route("/:id").get(controller.get).patch(controller.update).delete(controller.remove);

module.exports = router;
