const express = require("express");
const {
  listJobs,
  getRevenueByUser,
  getJobById,
  createJob,
  updateJob,
  transitionJobStatus,
  deleteJob,
} = require("../controllers/job.controller");

const router = express.Router();

router.get("/", listJobs);
router.get("/revenue/:userId", getRevenueByUser);
router.get("/:id", getJobById);
router.post("/", createJob);
router.put("/:id", updateJob);
router.patch("/:id/status", transitionJobStatus);
router.delete("/:id", deleteJob);

module.exports = router;
