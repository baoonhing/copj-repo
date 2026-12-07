const Notification = require("../models/notification.model");

const getMyNotifications = async (req, res) => {
    try {
        const userId = Number(req.params.userId);
        if (!userId) return res.status(400).json({ message: "Thieu userId!" });
        const list = await Notification.getNotificationsByUser(userId);
        return res.status(200).json(list);
    } catch (error) {
        console.error("Loi getMyNotifications:", error);
        return res.status(500).json({ message: "Loi server khi lay thong bao." });
    }
};

const readNotification = async (req, res) => {
    try {
        const id = Number(req.params.id);
        if (!id) return res.status(400).json({ message: "Thieu id thong bao!" });
        await Notification.markAsRead(id);
        return res.status(200).json({ message: "Da doc" });
    } catch (error) {
        console.error("Loi readNotification:", error);
        return res.status(500).json({ message: "Loi server." });
    }
};

module.exports = {
    getMyNotifications,
    readNotification,
};
