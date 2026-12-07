const express = require("express");
const { getMyNotifications, readNotification } = require("../controllers/notification.controller");
const router = express.Router();

router.get("/user/:userId", getMyNotifications);
router.put("/:id/read", readNotification);

module.exports = router;
