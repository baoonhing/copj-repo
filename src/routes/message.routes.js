const express = require("express");
const { sendMessage, getThread, getConversations } = require("../controllers/message.controller");
const router = express.Router();

// Gửi tin nhắn: POST /api/messages
router.post("/", sendMessage);

// Lấy danh sách cuộc trò chuyện của user: GET /api/messages/conversations/:userId
router.get("/conversations/:userId", getConversations);

// Lấy lịch sử tin nhắn giữa 2 người: GET /api/messages/thread/:userId/:otherId
router.get("/thread/:userId/:otherId", getThread);

module.exports = router;
