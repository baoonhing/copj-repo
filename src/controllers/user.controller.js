/* global Buffer */
const crypto = require("crypto");
const { sql, getPool } = require("../config/db");

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

function verifyPassword(password, stored) {
  if (!stored || !stored.includes(":")) return false;
  const [salt, original] = stored.split(":");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return crypto.timingSafeEqual(Buffer.from(original, "hex"), Buffer.from(derived, "hex"));
}

function deriveDisplayName(email, phone) {
  const clean = (email || "").trim();
  if (clean && !clean.endsWith("@phone.cowork.local") && clean.includes("@")) {
    const prefix = clean.split("@")[0].replace(/[._-]+/g, " ").trim();
    if (prefix) {
      return prefix
        .split(/\s+/)
        .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
        .join(" ");
    }
  }
  if (phone && phone.trim()) {
    return `Người dùng ${phone.trim().slice(-4)}`;
  }
  return "Tài khoản mới";
}

function computeRank(jobsDone) {
  if (jobsDone >= 10) return "kim cương";
  if (jobsDone >= 5) return "vàng";
  if (jobsDone >= 2) return "bạc";
  return "đồng";
}

function formatUserRow(row, stats = { jobsDone: 0, totalEarned: 0 }) {
  const jobsDone = Number(stats.jobsDone || 0);
  const totalEarned = Number(stats.totalEarned || 0);
  return {
    id: row.id,
    full_name: row.full_name,
    email: row.email,
    phone: row.phone || "",
    cccd: row.cccd || "",
    address: row.address || "Ký túc xá khu B",
    created_at: row.created_at,
    verified: Boolean(row.cccd && String(row.cccd).trim().length > 0),
    rating: jobsDone > 0 ? "5.0" : "0.0",
    rank: computeRank(jobsDone),
    points: Math.min(100, jobsDone * 10),
    jobsDone,
    totalEarned,
  };
}

async function getUserStats(pool, userId) {
  const res = await pool
    .request()
    .input("userId", sql.Int, userId)
    .query(`
      SELECT
        COUNT(*) AS jobsDone,
        ISNULL(SUM(reward), 0) AS totalEarned
      FROM Jobs
      WHERE worker_id = @userId AND status = 'done'
    `);
  return res.recordset[0] || { jobsDone: 0, totalEarned: 0 };
}

// POST /api/user/auth - login or register seamlessly across devices
const authUser = async (req, res) => {
  try {
    const rawEmail = (req.body.email || "").trim().toLowerCase();
    const rawPhone = (req.body.phone || "").trim();
    const rawCccd = (req.body.cccd || "").trim();
    const rawName = (req.body.full_name || "").trim();
    const rawPassword = req.body.password ? String(req.body.password) : "";
    const rawAddress = (req.body.address || "").trim();

    if (!rawEmail && !rawPhone) {
      return res.status(400).json({ error: "Vui lòng nhập email hoặc số điện thoại" });
    }

    const email = rawEmail || `${rawPhone}@phone.cowork.local`;
    const pool = await getPool();

    // Find by email first, or by phone if email was synthesized from phone
    let existing = await pool
      .request()
      .input("email", sql.VarChar(100), email)
      .query("SELECT * FROM Users WHERE email = @email");

    if (existing.recordset.length === 0 && rawPhone) {
      existing = await pool
        .request()
        .input("phone", sql.VarChar(20), rawPhone)
        .query("SELECT * FROM Users WHERE phone = @phone");
    }

    if (existing.recordset.length > 0) {
      const user = existing.recordset[0];

      // Update phone/cccd/name if newly provided
      const nextPhone = rawPhone || user.phone || null;
      const nextCccd = rawCccd || user.cccd || null;
      const nextName = rawName || user.full_name;
      const nextAddress = rawAddress || user.address || "Ký túc xá khu B";

      if (
        nextPhone !== user.phone ||
        nextCccd !== user.cccd ||
        nextName !== user.full_name ||
        nextAddress !== user.address
      ) {
        await pool
          .request()
          .input("id", sql.Int, user.id)
          .input("full_name", sql.NVarChar(100), nextName)
          .input("phone", sql.VarChar(20), nextPhone)
          .input("cccd", sql.VarChar(20), nextCccd)
          .input("address", sql.NVarChar(255), nextAddress)
          .query(`
            UPDATE Users
            SET full_name = @full_name, phone = @phone, cccd = @cccd, address = @address
            WHERE id = @id
          `);
      }

      const refreshed = await pool
        .request()
        .input("id", sql.Int, user.id)
        .query("SELECT * FROM Users WHERE id = @id");
      const stats = await getUserStats(pool, user.id);
      return res.status(200).json({ user: formatUserRow(refreshed.recordset[0], stats) });
    }

    const fullName = rawName || deriveDisplayName(email, rawPhone);
    const passwordHash = hashPassword(rawPassword || crypto.randomBytes(12).toString("hex"));
    const address = rawAddress || "Ký túc xá khu B";

    const inserted = await pool
      .request()
      .input("full_name", sql.NVarChar(100), fullName)
      .input("email", sql.VarChar(100), email)
      .input("password", sql.VarChar(255), passwordHash)
      .input("phone", sql.VarChar(20), rawPhone || null)
      .input("cccd", sql.VarChar(20), rawCccd || null)
      .input("address", sql.NVarChar(255), address)
      .query(`
        INSERT INTO Users (full_name, email, password, phone, cccd, address)
        OUTPUT INSERTED.*
        VALUES (@full_name, @email, @password, @phone, @cccd, @address)
      `);

    const created = inserted.recordset[0];
    return res.status(201).json({ user: formatUserRow(created, { jobsDone: 0, totalEarned: 0 }) });
  } catch (err) {
    console.error("authUser error:", err);
    return res.status(500).json({ error: "Lỗi máy chủ khi xác thực người dùng" });
  }
};

// GET /api/user/top-taskers
const getTopTaskers = async (req, res) => {
  try {
    const pool = await getPool();
    const result = await pool.request().query(`
      SELECT TOP 10
        u.id,
        u.full_name,
        u.cccd,
        COUNT(CASE WHEN j.status = 'done' THEN 1 END) AS jobsDone
      FROM Users u
      LEFT JOIN Jobs j ON j.worker_id = u.id
      GROUP BY u.id, u.full_name, u.cccd, u.created_at
      ORDER BY jobsDone DESC, u.created_at DESC
    `);

    const taskers = result.recordset.map((r) => {
      const jobsDone = Number(r.jobsDone || 0);
      const rank = computeRank(jobsDone);
      return {
        id: String(r.id),
        name: r.full_name,
        rating: jobsDone > 0 ? "5.0" : "0.0",
        rank,
        diamond: rank === "kim cương",
        jobsDone,
        online: true,
      };
    });

    return res.status(200).json({ taskers });
  } catch (err) {
    console.error("getTopTaskers error:", err);
    return res.status(500).json({ error: "Không thể tải danh sách taskers" });
  }
};

// GET /api/user/:id
const getUserById = async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: "ID người dùng không hợp lệ" });
    }
    const pool = await getPool();
    const result = await pool
      .request()
      .input("id", sql.Int, id)
      .query("SELECT * FROM Users WHERE id = @id");

    if (result.recordset.length === 0) {
      return res.status(404).json({ error: "Không tìm thấy người dùng" });
    }

    const stats = await getUserStats(pool, id);
    return res.status(200).json({ user: formatUserRow(result.recordset[0], stats) });
  } catch (err) {
    console.error("getUserById error:", err);
    return res.status(500).json({ error: "Lỗi máy chủ khi tải thông tin người dùng" });
  }
};

// PUT /api/user/:id
const updateUser = async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: "ID người dùng không hợp lệ" });
    }

    const pool = await getPool();
    const current = await pool
      .request()
      .input("id", sql.Int, id)
      .query("SELECT * FROM Users WHERE id = @id");

    if (current.recordset.length === 0) {
      return res.status(404).json({ error: "Không tìm thấy người dùng" });
    }

    const user = current.recordset[0];
    const fullName = (req.body.full_name ?? user.full_name ?? "").trim() || user.full_name;
    const email = (req.body.email ?? user.email ?? "").trim().toLowerCase() || user.email;
    const phone = req.body.phone !== undefined ? String(req.body.phone).trim() || null : user.phone;
    const address =
      req.body.address !== undefined ? String(req.body.address).trim() || null : user.address;
    const cccd = req.body.cccd !== undefined ? String(req.body.cccd).trim() || null : user.cccd;

    if (email !== user.email) {
      const dup = await pool
        .request()
        .input("email", sql.VarChar(100), email)
        .input("id", sql.Int, id)
        .query("SELECT id FROM Users WHERE email = @email AND id <> @id");
      if (dup.recordset.length > 0) {
        return res.status(409).json({ error: "Email này đã được sử dụng bởi tài khoản khác" });
      }
    }

    await pool
      .request()
      .input("id", sql.Int, id)
      .input("full_name", sql.NVarChar(100), fullName)
      .input("email", sql.VarChar(100), email)
      .input("phone", sql.VarChar(20), phone)
      .input("address", sql.NVarChar(255), address)
      .input("cccd", sql.VarChar(20), cccd)
      .query(`
        UPDATE Users
        SET full_name = @full_name, email = @email, phone = @phone, address = @address, cccd = @cccd
        WHERE id = @id
      `);

    const updated = await pool
      .request()
      .input("id", sql.Int, id)
      .query("SELECT * FROM Users WHERE id = @id");
    const stats = await getUserStats(pool, id);
    return res.status(200).json({ user: formatUserRow(updated.recordset[0], stats) });
  } catch (err) {
    console.error("updateUser error:", err);
    return res.status(500).json({ error: "Lỗi máy chủ khi cập nhật người dùng" });
  }
};

module.exports = {
  authUser,
  getTopTaskers,
  getUserById,
  updateUser,
  verifyPassword,
};
