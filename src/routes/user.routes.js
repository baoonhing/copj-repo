const express = require("express");
const { register, loginByEmail, login, getUsers, updateUser, deleteUser } = require("../controllers/user.controller");
const router = express.Router();

// Lấy danh sách user: GET /api/user
router.get("/", getUsers);

// Đăng ký: POST /api/user/register
router.post("/register", register);

// Đăng nhập bằng email: POST /api/user/login-email
router.post("/login-email", loginByEmail);

// Đăng nhập bằng email + mật khẩu: POST /api/user/login
router.post("/login", login);

// Cập nhật thông tin user: PUT /api/user/:id
router.put("/:id", updateUser);

// Xóa user: DELETE /api/user/:id
router.delete("/:id", deleteUser);

module.exports = router;
