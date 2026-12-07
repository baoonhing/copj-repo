const express = require("express");
const { createFeedback, getFeedbacks, checkFeedback } = require("../controllers/feedback.controller");
const router = express.Router();

router.post("/", createFeedback);
router.get("/", getFeedbacks);
router.get("/check", checkFeedback);

module.exports = router;
