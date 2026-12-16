const express = require("express");
const { sendMessage, getThread, getConversations, getUnreadCount } = require("../controllers/message.controller");
const router = express.Router();

// Gửi tin nhắn: POST /api/messages
router.post("/", sendMessage);

// Đếm tin nhắn chưa đọc: GET /api/messages/unread-count/:userId
router.get("/unread-count/:userId", getUnreadCount);

// Lấy danh sách cuộc trò chuyện của user: GET /api/messages/conversations/:userId
router.get("/conversations/:userId", getConversations);

// Lấy lịch sử tin nhắn giữa 2 người: GET /api/messages/thread/:userId/:otherId
router.get("/thread/:userId/:otherId", getThread);

module.exports = router;
