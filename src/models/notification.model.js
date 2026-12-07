const { sql, poolPromise } = require("../config/db");

const createNotification = async ({ user_id, job_id = null, type, title, content }) => {
    const pool = await poolPromise;
    const result = await pool
        .request()
        .input("user_id", sql.Int, user_id)
        .input("job_id", sql.Int, job_id || null)
        .input("type", sql.VarChar(50), type)
        .input("title", sql.NVarChar(200), title)
        .input("content", sql.NVarChar(500), content)
        .query(`
            INSERT INTO Notifications (user_id, job_id, type, title, content)
            OUTPUT INSERTED.*
            VALUES (@user_id, @job_id, @type, @title, @content)
        `);
    return result.recordset[0];
};

const getNotificationsByUser = async (userId) => {
    const pool = await poolPromise;
    const result = await pool
        .request()
        .input("user_id", sql.Int, userId)
        .query("SELECT * FROM Notifications WHERE user_id = @user_id ORDER BY id DESC");
    return result.recordset;
};

const markAsRead = async (id) => {
    const pool = await poolPromise;
    await pool
        .request()
        .input("id", sql.Int, id)
        .query("UPDATE Notifications SET is_read = 1 WHERE id = @id");
};

module.exports = {
    createNotification,
    getNotificationsByUser,
    markAsRead,
};
