const express = require("express");
const {
  authUser,
  getTopTaskers,
  getUserById,
  updateUser,
} = require("../controllers/user.controller");

const router = express.Router();

router.post("/auth", authUser);
router.get("/top-taskers", getTopTaskers);
router.get("/:id", getUserById);
router.put("/:id", updateUser);

module.exports = router;
