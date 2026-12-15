const { sql, poolPromise } = require("../config/db");

const createFeedback = async ({ job_id, from_user_id, to_user_id, rating, comment, images }) => {
    const pool = await poolPromise;
    const result = await pool
        .request()
        .input("job_id", sql.Int, job_id)
        .input("from_user_id", sql.Int, from_user_id)
        .input("to_user_id", sql.Int, to_user_id)
        .input("rating", sql.Int, rating)
        .input("comment", sql.NVarChar(sql.MAX), comment || null)
        .input("images", sql.NVarChar(sql.MAX), images ? JSON.stringify(images) : null)
        .query(`
            INSERT INTO Feedbacks (job_id, from_user_id, to_user_id, rating, comment, images)
            OUTPUT INSERTED.*
            VALUES (@job_id, @from_user_id, @to_user_id, @rating, @comment, @images)
        `);
    return result.recordset[0];
};

const FEEDBACK_SELECT = `
    SELECT f.*,
           u1.full_name AS from_name, u1.cccd AS from_cccd,
           u2.full_name AS to_name,
           j.title AS job_title
    FROM Feedbacks f
    JOIN Users u1 ON f.from_user_id = u1.id
    JOIN Users u2 ON f.to_user_id = u2.id
    LEFT JOIN Jobs j ON f.job_id = j.id
`;

const getAllFeedbacks = async () => {
    const pool = await poolPromise;
    const result = await pool
        .request()
        .query(`${FEEDBACK_SELECT} ORDER BY f.id DESC`);
    return result.recordset;
};

const getFeedbacksByJob = async (jobId) => {
    const pool = await poolPromise;
    const result = await pool
        .request()
        .input("job_id", sql.Int, jobId)
        .query(`${FEEDBACK_SELECT} WHERE f.job_id = @job_id ORDER BY f.id DESC`);
    return result.recordset;
};

const hasFeedback = async (jobId, fromUserId) => {
    const pool = await poolPromise;
    const result = await pool
        .request()
        .input("job_id", sql.Int, jobId)
        .input("from_user_id", sql.Int, fromUserId)
        .query("SELECT TOP 1 id FROM Feedbacks WHERE job_id = @job_id AND from_user_id = @from_user_id");
    return result.recordset.length > 0;
};

module.exports = {
    createFeedback,
    getAllFeedbacks,
    getFeedbacksByJob,
    hasFeedback,
};
