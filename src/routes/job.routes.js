const express = require("express");
const { createJob, getMyJobs, getJobDetail, deleteJob, getAllOpenJobs, acceptJob, getAcceptedJobs, updateJobStatus, updateJob } = require("../controllers/job.controller");
const router = express.Router();

// Lấy tất cả việc đang tuyển: GET /api/jobs
router.get("/", getAllOpenJobs);

// Đăng việc mới: POST /api/jobs
router.post("/", createJob);

// Lấy lịch sử đăng việc của user: GET /api/jobs/user/:userId
router.get("/user/:userId", getMyJobs);

// Lấy lịch sử nhận việc của worker: GET /api/jobs/worker/:workerId
router.get("/worker/:workerId", getAcceptedJobs);

// Nhận thực hiện công việc: POST /api/jobs/:id/accept
router.post("/:id/accept", acceptJob);

// Cập nhật trạng thái công việc: PUT /api/jobs/:id/status
router.put("/:id/status", updateJobStatus);

// Cập nhật nội dung công việc: PUT /api/jobs/:id
router.put("/:id", updateJob);

// Lấy chi tiết 1 công việc: GET /api/jobs/:id
router.get("/:id", getJobDetail);

// Xóa 1 công việc: DELETE /api/jobs/:id
router.delete("/:id", deleteJob);

module.exports = router;
