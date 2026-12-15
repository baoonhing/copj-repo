const Feedback = require("../models/feedback.model");

const createFeedback = async (req, res) => {
    try {
        const { job_id, from_user_id, to_user_id, rating, comment, images } = req.body;
        if (!job_id || !from_user_id || !to_user_id || !rating) {
            return res.status(400).json({ message: "Thieu thong tin danh gia!" });
        }
        const already = await Feedback.hasFeedback(Number(job_id), Number(from_user_id));
        if (already) {
            return res.status(409).json({ message: "Ban da danh gia cong viec nay roi!" });
        }
        const saved = await Feedback.createFeedback({
            job_id: Number(job_id),
            from_user_id: Number(from_user_id),
            to_user_id: Number(to_user_id),
            rating: Number(rating),
            comment,
            images,
        });
        return res.status(201).json(saved);
    } catch (error) {
        console.error("Loi createFeedback:", error);
        return res.status(500).json({ message: "Loi server khi gui danh gia." });
    }
};

const getFeedbacks = async (req, res) => {
    try {
        const jobId = req.query.jobId ? Number(req.query.jobId) : null;
        const list = jobId
            ? await Feedback.getFeedbacksByJob(jobId)
            : await Feedback.getAllFeedbacks();
        return res.status(200).json(list);
    } catch (error) {
        console.error("Loi getFeedbacks:", error);
        return res.status(500).json({ message: "Loi server khi lay danh gia." });
    }
};

const checkFeedback = async (req, res) => {
    try {
        const jobId = Number(req.query.jobId);
        const fromUserId = Number(req.query.fromUserId);
        if (!jobId || !fromUserId) return res.status(200).json({ exists: false });
        const exists = await Feedback.hasFeedback(jobId, fromUserId);
        return res.status(200).json({ exists });
    } catch (error) {
        return res.status(500).json({ exists: false });
    }
};

module.exports = {
    createFeedback,
    getFeedbacks,
    checkFeedback,
};
