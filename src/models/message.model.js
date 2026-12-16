const { sql, poolPromise } = require("../config/db");

let isReadColumnEnsured = false;
const ensureIsReadColumn = async (pool) => {
    if (isReadColumnEnsured) return;
    await pool.request().query(`
        IF COL_LENGTH('Messages', 'is_read') IS NULL
        ALTER TABLE Messages ADD is_read BIT NOT NULL DEFAULT 0;
    `);
    isReadColumnEnsured = true;
};

// Gửi 1 tin nhắn mới
const createMessage = async ({ sender_id, receiver_id, job_id = null, content }) => {
    const pool = await poolPromise;
    await ensureIsReadColumn(pool);
    const result = await pool
        .request()
        .input("sender_id", sql.Int, sender_id)
        .input("receiver_id", sql.Int, receiver_id)
        .input("job_id", sql.Int, job_id || null)
        .input("content", sql.NVarChar(sql.MAX), content)
        .query(`
            INSERT INTO Messages (sender_id, receiver_id, job_id, content)
            OUTPUT INSERTED.*
            VALUES (@sender_id, @receiver_id, @job_id, @content)
        `);
    return result.recordset[0];
};

// Lấy toàn bộ tin nhắn giữa 2 người dùng và đánh dấu đã đọc
const getThread = async (userId, otherId) => {
    const pool = await poolPromise;
    await ensureIsReadColumn(pool);
    await pool
        .request()
        .input("userId", sql.Int, userId)
        .input("otherId", sql.Int, otherId)
        .query(`
            UPDATE Messages
            SET is_read = 1
            WHERE sender_id = @otherId AND receiver_id = @userId AND ISNULL(is_read, 0) = 0
        `);
    const result = await pool
        .request()
        .input("userId", sql.Int, userId)
        .input("otherId", sql.Int, otherId)
        .query(`
            SELECT * FROM Messages
            WHERE (sender_id = @userId AND receiver_id = @otherId)
               OR (sender_id = @otherId AND receiver_id = @userId)
            ORDER BY id ASC
        `);
    return result.recordset;
};

// Lấy danh sách các cuộc trò chuyện của 1 người dùng (tin nhắn mới nhất mỗi người)
const getConversations = async (userId) => {
    const pool = await poolPromise;
    await ensureIsReadColumn(pool);
    const result = await pool
        .request()
        .input("userId", sql.Int, userId)
        .query(`
            WITH PartnerMsgs AS (
                SELECT
                    CASE WHEN sender_id = @userId THEN receiver_id ELSE sender_id END AS other_id,
                    content,
                    created_at,
                    id,
                    ROW_NUMBER() OVER (
                        PARTITION BY CASE WHEN sender_id = @userId THEN receiver_id ELSE sender_id END
                        ORDER BY id DESC
                    ) AS rn
                FROM Messages
                WHERE sender_id = @userId OR receiver_id = @userId
            )
            SELECT p.other_id, u.full_name AS other_name, u.cccd AS other_cccd, p.content AS last_message, p.created_at,
                   (SELECT COUNT(*) FROM Messages m WHERE m.sender_id = p.other_id AND m.receiver_id = @userId AND ISNULL(m.is_read, 0) = 0) AS unread_count
            FROM PartnerMsgs p
            JOIN Users u ON p.other_id = u.id
            WHERE p.rn = 1
            ORDER BY p.id DESC
        `);
    return result.recordset;
};

// Đếm tổng số tin nhắn chưa đọc của người dùng
const getUnreadCount = async (userId) => {
    const pool = await poolPromise;
    await ensureIsReadColumn(pool);
    const result = await pool
        .request()
        .input("userId", sql.Int, userId)
        .query(`
            SELECT COUNT(*) AS unread_count
            FROM Messages
            WHERE receiver_id = @userId AND ISNULL(is_read, 0) = 0
        `);
    return Number(result.recordset[0]?.unread_count || 0);
};

module.exports = {
    createMessage,
    getThread,
    getConversations,
    getUnreadCount,
};
