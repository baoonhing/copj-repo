const Message = require("../models/message.model");

const sendMessage = async (req, res) => {
    try {
        const { sender_id, receiver_id, job_id, content } = req.body;
        if (!sender_id || !receiver_id || !content || !content.trim()) {
            return res.status(400).json({ message: "Thieu thong tin tin nhan!" });
        }
        const msg = await Message.createMessage({
            sender_id: Number(sender_id),
            receiver_id: Number(receiver_id),
            job_id: job_id ? Number(job_id) : null,
            content: content.trim(),
        });
        return res.status(201).json(msg);
    } catch (error) {
        console.error("Loi sendMessage:", error);
        return res.status(500).json({ message: "Loi server khi gui tin nhan." });
    }
};

const getThread = async (req, res) => {
    try {
        const userId = Number(req.params.userId);
        const otherId = Number(req.params.otherId);
        if (!userId || !otherId) {
            return res.status(400).json({ message: "Thieu userId hoac otherId!" });
        }
        const messages = await Message.getThread(userId, otherId);
        return res.status(200).json(messages);
    } catch (error) {
        console.error("Loi getThread:", error);
        return res.status(500).json({ message: "Loi server khi lay tin nhan." });
    }
};

const getConversations = async (req, res) => {
    try {
        const userId = Number(req.params.userId);
        if (!userId) {
            return res.status(400).json({ message: "Thieu userId!" });
        }
        const list = await Message.getConversations(userId);
        return res.status(200).json(list);
    } catch (error) {
        console.error("Loi getConversations:", error);
        return res.status(500).json({ message: "Loi server khi lay danh sach chat." });
    }
};

const getUnreadCount = async (req, res) => {
    try {
        const userId = Number(req.params.userId);
        if (!userId) {
            return res.status(200).json({ unreadCount: 0 });
        }
        const unreadCount = await Message.getUnreadCount(userId);
        return res.status(200).json({ unreadCount });
    } catch (error) {
        console.error("Loi getUnreadCount:", error);
        return res.status(500).json({ unreadCount: 0 });
    }
};

module.exports = {
    sendMessage,
    getThread,
    getConversations,
    getUnreadCount,
};
