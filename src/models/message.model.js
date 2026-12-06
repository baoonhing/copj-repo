const { sql, poolPromise } = require("../config/db");

// Gửi 1 tin nhắn mới
const createMessage = async ({ sender_id, receiver_id, job_id = null, content }) => {
    const pool = await poolPromise;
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

// Lấy toàn bộ tin nhắn giữa 2 người dùng
const getThread = async (userId, otherId) => {
    const pool = await poolPromise;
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
            SELECT p.other_id, u.full_name AS other_name, u.cccd AS other_cccd, p.content AS last_message, p.created_at
            FROM PartnerMsgs p
            JOIN Users u ON p.other_id = u.id
            WHERE p.rn = 1
            ORDER BY p.id DESC
        `);
    return result.recordset;
};

module.exports = {
    createMessage,
    getThread,
    getConversations,
};
