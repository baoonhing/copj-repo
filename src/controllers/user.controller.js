const bcrypt = require("bcryptjs");
const User = require("../models/user.model");

// 1. Đăng ký tài khoản mới
const register = async (req, res) => {
    try {
        const { full_name, email, phone, cccd, password } = req.body;

        if (!full_name || !email || !password) {
            return res.status(400).json({ message: "Vui long nhap day du ten nguoi dung, email va mat khau!" });
        }

        // Kiểm tra xem email đã có trong bảng Users chưa
        const existingUser = await User.findByEmail(email.trim().toLowerCase());
        if (existingUser) {
            return res.status(409).json({ message: "Email nay da duoc dang ky! Vui long chon Dang nhap." });
        }

        // Mã hóa mật khẩu nếu có
        const hashedPassword = password ? await bcrypt.hash(password, 10) : null;

        const newUser = await User.createUser({
            full_name: full_name.trim(),
            email: email.trim().toLowerCase(),
            phone: phone ? phone.trim() : null,
            cccd: cccd ? cccd.trim() : null,
            password: hashedPassword,
        });

        return res.status(201).json({
            message: "Dang ky thanh cong!",
            user: newUser,
        });
    } catch (error) {
        console.error("Loi register:", error);
        return res.status(500).json({ message: "Loi server khi dang ky." });
    }
};

// 2. Đăng nhập bằng Email (nếu đã tạo tài khoản trước đó)
const loginByEmail = async (req, res) => {
    try {
        const { email } = req.body;

        if (!email) {
            return res.status(400).json({ message: "Vui long nhap email!" });
        }

        const user = await User.findByEmail(email.trim().toLowerCase());
        if (!user) {
            return res.status(404).json({ message: "Email nay chua duoc dang ky!" });
        }

        return res.status(200).json({
            message: "Dang nhap thanh cong!",
            user: {
                id: user.id,
                full_name: user.full_name,
                email: user.email,
                phone: user.phone,
                cccd: user.cccd,
                address: user.address,
                created_at: user.created_at,
            },
        });
    } catch (error) {
        console.error("Loi loginByEmail:", error);
        return res.status(500).json({ message: "Loi server khi dang nhap." });
    }
};

// 3. Đăng nhập bằng Email + Mật khẩu (dự phòng nếu sau này cần)
const login = async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({ message: "Vui long nhap email va mat khau!" });
        }

        const user = await User.findByEmail(email.trim().toLowerCase());
        if (!user || !user.password) {
            return res.status(401).json({ message: "Email hoac mat khau khong dung!" });
        }

        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
            return res.status(401).json({ message: "Email hoac mat khau khong dung!" });
        }

        return res.status(200).json({
            message: "Dang nhap thanh cong!",
            user: {
                id: user.id,
                full_name: user.full_name,
                email: user.email,
                phone: user.phone,
                cccd: user.cccd,
                address: user.address,
                created_at: user.created_at,
            },
        });
    } catch (error) {
        console.error("Loi login:", error);
        return res.status(500).json({ message: "Loi server khi dang nhap." });
    }
};

// 4. Lấy danh sách tài khoản
const getUsers = async (req, res) => {
    try {
        const users = await User.getAllUsers();
        return res.status(200).json(users);
    } catch (error) {
        console.error("Loi getUsers:", error);
        return res.status(500).json({ message: "Loi server khi lay danh sach user." });
    }
};

// 5. Cập nhật thông tin tài khoản
const updateUser = async (req, res) => {
    try {
        const id = Number(req.params.id);
        const { full_name, phone, email, address, cccd } = req.body;

        if (!id || !full_name || !email) {
            return res.status(400).json({ message: "Thieu thong tin bat buoc (ten, email)!" });
        }

        const updatedUser = await User.updateUser(id, {
            full_name: full_name.trim(),
            phone: phone ? phone.trim() : null,
            email: email.trim().toLowerCase(),
            address: address ? address.trim() : null,
            cccd: cccd ? String(cccd).trim() : null,
        });

        if (!updatedUser) {
            return res.status(404).json({ message: "Khong tim thay tai khoan!" });
        }

        return res.status(200).json({
            message: "Cap nhat thanh cong!",
            user: updatedUser,
        });
    } catch (error) {
        console.error("Loi updateUser:", error);
        return res.status(500).json({ message: "Loi server khi cap nhat thong tin." });
    }
};

// 6. Xóa tài khoản
const deleteUser = async (req, res) => {
    try {
        const id = Number(req.params.id);
        const deleted = await User.deleteUser(id);
        if (!deleted) {
            return res.status(404).json({ message: "Khong tim thay tai khoan!" });
        }
        return res.status(200).json({ message: "Da xoa tai khoan thanh cong!" });
    } catch (error) {
        console.error("Loi deleteUser:", error);
        return res.status(500).json({ message: "Loi server khi xoa tai khoan." });
    }
};

module.exports = {
    register,
    loginByEmail,
    login,
    getUsers,
    updateUser,
    deleteUser,
};
