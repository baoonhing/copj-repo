const Job = require("../models/job.model");

const createJob = async (req, res) => {
    try {
        const { user_id, title, location, reward, job_type, time_option, description, experience, images } = req.body;
        if (!user_id || !title || !reward) {
            return res.status(400).json({ message: "Thieu thong tin dang viec (user_id, title, reward)!" });
        }

        const newJob = await Job.createJob({
            user_id: Number(user_id),
            title: title.trim(),
            location: location ? location.trim() : null,
            reward: Number(reward),
            job_type,
            time_option,
            description,
            experience,
            images,
        });

        return res.status(201).json({
            message: "Dang viec thanh cong!",
            job: newJob,
        });
    } catch (error) {
        console.error("Loi createJob:", error);
        return res.status(500).json({ message: "Loi server khi dang viec." });
    }
};

const getMyJobs = async (req, res) => {
    try {
        const userId = Number(req.params.userId);
        if (!userId) {
            return res.status(400).json({ message: "Thieu userId!" });
        }
        const jobs = await Job.getJobsByUserId(userId);
        return res.status(200).json(jobs);
    } catch (error) {
        console.error("Loi getMyJobs:", error);
        return res.status(500).json({ message: "Loi server khi lay lich su dang viec." });
    }
};

const getJobDetail = async (req, res) => {
    try {
        const id = Number(req.params.id);
        if (!id) {
            return res.status(400).json({ message: "Thieu id cong viec!" });
        }
        const job = await Job.getJobById(id);
        if (!job) {
            return res.status(404).json({ message: "Khong tim thay cong viec!" });
        }
        return res.status(200).json(job);
    } catch (error) {
        console.error("Loi getJobDetail:", error);
        return res.status(500).json({ message: "Loi server khi lay chi tiet cong viec." });
    }
};

const deleteJob = async (req, res) => {
    try {
        const id = Number(req.params.id);
        if (!id) {
            return res.status(400).json({ message: "Thieu id cong viec!" });
        }
        const deleted = await Job.deleteJob(id);
        if (!deleted) {
            return res.status(404).json({ message: "Khong tim thay cong viec!" });
        }
        return res.status(200).json({ message: "Da xoa cong viec!" });
    } catch (error) {
        console.error("Loi deleteJob:", error);
        return res.status(500).json({ message: "Loi server khi xoa cong viec." });
    }
};

const getAllOpenJobs = async (req, res) => {
    try {
        const jobs = await Job.getAllOpenJobs();
        return res.status(200).json(jobs);
    } catch (error) {
        console.error("Loi getAllOpenJobs:", error);
        return res.status(500).json({ message: "Loi server khi lay danh sach viec lam." });
    }
};

const acceptJob = async (req, res) => {
    try {
        const jobId = Number(req.params.id);
        const { worker_id } = req.body;
        if (!jobId || !worker_id) {
            return res.status(400).json({ message: "Thieu thong tin nhan viec!" });
        }

        const updated = await Job.acceptJob(jobId, Number(worker_id));
        if (!updated) {
            return res.status(400).json({ message: "Khong the nhan viec nay (da co nguoi nhan hoac la viec cua ban)." });
        }
        return res.status(200).json({ message: "Nhan viec thanh cong!", job: updated });
    } catch (error) {
        console.error("Loi acceptJob:", error);
        return res.status(500).json({ message: "Loi server khi nhan viec." });
    }
};

const getAcceptedJobs = async (req, res) => {
    try {
        const workerId = Number(req.params.workerId);
        if (!workerId) {
            return res.status(400).json({ message: "Thieu workerId!" });
        }
        const jobs = await Job.getJobsByWorkerId(workerId);
        return res.status(200).json(jobs);
    } catch (error) {
        console.error("Loi getAcceptedJobs:", error);
        return res.status(500).json({ message: "Loi server khi lay lich su nhan viec." });
    }
};

const updateJobStatus = async (req, res) => {
    try {
        const id = Number(req.params.id);
        const { status } = req.body;
        if (!id || !status) {
            return res.status(400).json({ message: "Thieu id hoac status!" });
        }
        const updated = await Job.updateJobStatus(id, status);
        if (!updated) {
            return res.status(404).json({ message: "Khong tim thay cong viec!" });
        }
        return res.status(200).json(updated);
    } catch (error) {
        console.error("Loi updateJobStatus:", error);
        return res.status(500).json({ message: "Loi server khi cap nhat trang thai." });
    }
};

module.exports = {
    createJob,
    getMyJobs,
    getJobDetail,
    deleteJob,
    getAllOpenJobs,
    acceptJob,
    getAcceptedJobs,
    updateJobStatus,
};
