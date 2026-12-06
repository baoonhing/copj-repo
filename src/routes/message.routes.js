const express = require("express");
const {
  listConversations,
  getThread,
  sendMessage,
} = require("../controllers/message.controller");

const router = express.Router();

router.get("/conversations/:userId", listConversations);
router.get("/thread", getThread);
router.post("/", sendMessage);

module.exports = router;
