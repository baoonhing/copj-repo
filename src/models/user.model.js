const { sql, poolPromise } = require("../config/db");
const { getRatingSubquery } = require("../utils/ratingSql");

// Tìm 1 người dùng theo email
const findByEmail = async (email) => {
    const pool = await poolPromise;
    const result = await pool
        .request()
        .input("email", sql.VarChar(100), email)
        .query(`
            SELECT id, full_name, email, phone, cccd, address, password, created_at,
                   ${getRatingSubquery("Users.id")} AS rating
            FROM Users WHERE email = @email
        `);
    return result.recordset[0];
};

// Thêm người dùng mới vào bảng Users
const createUser = async ({ full_name, email, phone = null, cccd = null, password = null }) => {
    const pool = await poolPromise;
    const result = await pool
        .request()
        .input("full_name", sql.NVarChar(100), full_name)
        .input("email", sql.VarChar(100), email)
        .input("phone", sql.VarChar(20), phone || null)
        .input("cccd", sql.VarChar(20), cccd || null)
        .input("password", sql.VarChar(255), password || null)
        .query(`
            INSERT INTO Users (full_name, email, phone, cccd, password)
            OUTPUT INSERTED.id, INSERTED.full_name, INSERTED.email, INSERTED.phone, INSERTED.cccd, INSERTED.created_at
            VALUES (@full_name, @email, @phone, @cccd, @password)
        `);
    return result.recordset[0];
};

// Lấy danh sách tất cả người dùng (ẩn cột password để bảo mật)
const getAllUsers = async () => {
    const pool = await poolPromise;
    const result = await pool
        .request()
        .query(`
            SELECT id, full_name, email, phone, cccd, address, created_at,
                   ${getRatingSubquery("Users.id")} AS rating
            FROM Users ORDER BY id DESC
        `);
    return result.recordset;
};

// Cập nhật thông tin người dùng
const updateUser = async (id, { full_name, phone, email, address, cccd = null }) => {
    const pool = await poolPromise;
    const result = await pool
        .request()
        .input("id", sql.Int, id)
        .input("full_name", sql.NVarChar(100), full_name)
        .input("phone", sql.VarChar(20), phone || null)
        .input("email", sql.VarChar(100), email)
        .input("address", sql.NVarChar(255), address || null)
        .input("cccd", sql.VarChar(20), cccd || null)
        .query(`
            UPDATE Users
            SET full_name = @full_name,
                phone = @phone,
                email = @email,
                address = @address,
                cccd = COALESCE(@cccd, cccd)
            OUTPUT INSERTED.id, INSERTED.full_name, INSERTED.email, INSERTED.phone, INSERTED.cccd, INSERTED.address, INSERTED.created_at
            WHERE id = @id
        `);
    return result.recordset[0];
};

// Xóa người dùng theo id
const deleteUser = async (id) => {
    const pool = await poolPromise;
    const result = await pool
        .request()
        .input("id", sql.Int, id)
        .query("DELETE FROM Users WHERE id = @id");
    return result.rowsAffected[0] > 0;
};

module.exports = {
    findByEmail,
    createUser,
    getAllUsers,
    updateUser,
    deleteUser,
};
