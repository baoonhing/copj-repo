const { sql, poolPromise } = require("../config/db");
const { getRatingSubquery } = require("../utils/ratingSql");

// Thêm công việc mới vào bảng Jobs
const createJob = async ({ user_id, title, location, reward, job_type, time_option, description, experience, images }) => {
    const pool = await poolPromise;
    const result = await pool
        .request()
        .input("user_id", sql.Int, user_id)
        .input("title", sql.NVarChar(200), title)
        .input("location", sql.NVarChar(255), location || null)
        .input("reward", sql.Int, reward)
        .input("job_type", sql.NVarChar(50), job_type || null)
        .input("time_option", sql.NVarChar(50), time_option || null)
        .input("description", sql.NVarChar(sql.MAX), description || null)
        .input("experience", sql.NVarChar(100), experience || "Không yêu cầu kinh nghiệm")
        .input("images", sql.NVarChar(sql.MAX), images ? JSON.stringify(images) : null)
        .query(`
            INSERT INTO Jobs (user_id, title, location, reward, job_type, time_option, description, experience, images)
            OUTPUT INSERTED.*
            VALUES (@user_id, @title, @location, @reward, @job_type, @time_option, @description, @experience, @images)
        `);
    return result.recordset[0];
};

// Lấy lịch sử đăng việc của 1 tài khoản (ẩn các bài người đăng đã xóa)
const getJobsByUserId = async (user_id) => {
    const pool = await poolPromise;
    const result = await pool
        .request()
        .input("user_id", sql.Int, user_id)
        .query(`
            SELECT j.*,
                   w.full_name AS worker_name,
                   w.cccd AS worker_cccd,
                   ${getRatingSubquery("w.id")} AS worker_rating
            FROM Jobs j
            LEFT JOIN Users w ON j.worker_id = w.id
            WHERE j.user_id = @user_id AND (j.hidden_by_poster = 0 OR j.hidden_by_poster IS NULL)
            ORDER BY j.id DESC
        `);
    return result.recordset;
};

// Lấy chi tiết 1 công việc theo id (JOIN với bảng Users để lấy tên, CCCD người đăng và người nhận)
const getJobById = async (id) => {
    const pool = await poolPromise;
    const result = await pool
        .request()
        .input("id", sql.Int, id)
        .query(`
            SELECT j.*, u.full_name AS poster_name, u.cccd AS poster_cccd,
                   ${getRatingSubquery("u.id")} AS poster_rating,
                   w.full_name AS worker_name, w.cccd AS worker_cccd,
                   ${getRatingSubquery("w.id")} AS worker_rating
            FROM Jobs j
            JOIN Users u ON j.user_id = u.id
            LEFT JOIN Users w ON j.worker_id = w.id
            WHERE j.id = @id
        `);
    return result.recordset[0];
};

// Xóa công việc theo id (nếu đã hoàn thành thì chỉ ẩn phía người đăng để không mất tiền của người nhận)
const deleteJob = async (id) => {
    const pool = await poolPromise;
    const check = await pool
        .request()
        .input("id", sql.Int, id)
        .query("SELECT status FROM Jobs WHERE id = @id");
    const job = check.recordset[0];
    if (!job) return false;

    if (job.status === "done") {
        const res = await pool
            .request()
            .input("id", sql.Int, id)
            .query("UPDATE Jobs SET hidden_by_poster = 1 WHERE id = @id");
        return res.rowsAffected[0] > 0;
    }

    const result = await pool
        .request()
        .input("id", sql.Int, id)
        .query("DELETE FROM Jobs WHERE id = @id");
    return result.rowsAffected[0] > 0;
};

// Lấy tất cả công việc đang chờ người nhận (cho tab Tìm việc)
const getAllOpenJobs = async () => {
    const pool = await poolPromise;
    const result = await pool
        .request()
        .query(`
            SELECT j.*, u.full_name AS poster_name, u.cccd AS poster_cccd,
                   ${getRatingSubquery("u.id")} AS poster_rating
            FROM Jobs j
            JOIN Users u ON j.user_id = u.id
            WHERE j.status = 'pending'
            ORDER BY j.id DESC
        `);
    return result.recordset;
};

// Nhận thực hiện công việc (gán worker_id và đổi status sang 'accepted')
const acceptJob = async (jobId, workerId) => {
    const pool = await poolPromise;
    const result = await pool
        .request()
        .input("id", sql.Int, jobId)
        .input("worker_id", sql.Int, workerId)
        .query(`
            UPDATE Jobs
            SET status = 'accepted', worker_id = @worker_id
            OUTPUT INSERTED.*
            WHERE id = @id AND status = 'pending' AND user_id <> @worker_id
        `);
    return result.recordset[0];
};

// Lấy danh sách công việc mà user đã nhận làm (worker_id)
const getJobsByWorkerId = async (worker_id) => {
    const pool = await poolPromise;
    const result = await pool
        .request()
        .input("worker_id", sql.Int, worker_id)
        .query("SELECT * FROM Jobs WHERE worker_id = @worker_id ORDER BY id DESC");
    return result.recordset;
};

// Cập nhật trạng thái công việc (doing, done, pending...)
const updateJobStatus = async (id, status) => {
    const pool = await poolPromise;
    const query =
        status === "done"
            ? "UPDATE Jobs SET status = @status, completed_at = GETDATE() OUTPUT INSERTED.* WHERE id = @id"
            : "UPDATE Jobs SET status = @status OUTPUT INSERTED.* WHERE id = @id";
    const result = await pool
        .request()
        .input("id", sql.Int, id)
        .input("status", sql.VarChar(30), status)
        .query(query);
    return result.recordset[0];
};

// Cập nhật nội dung bài đăng (chỉ khi chưa hoàn thành)
const updateJob = async (id, { title, location, reward, job_type, time_option, description, experience, images }) => {
    const pool = await poolPromise;
    const result = await pool
        .request()
        .input("id", sql.Int, id)
        .input("title", sql.NVarChar(200), title)
        .input("location", sql.NVarChar(255), location || null)
        .input("reward", sql.Int, reward)
        .input("job_type", sql.NVarChar(50), job_type || null)
        .input("time_option", sql.NVarChar(50), time_option || null)
        .input("description", sql.NVarChar(sql.MAX), description || null)
        .input("experience", sql.NVarChar(100), experience || "Không yêu cầu kinh nghiệm")
        .input("images", sql.NVarChar(sql.MAX), images ? JSON.stringify(images) : null)
        .query(`
            UPDATE Jobs
            SET title = @title,
                location = @location,
                reward = @reward,
                job_type = @job_type,
                time_option = @time_option,
                description = @description,
                experience = @experience,
                images = @images
            OUTPUT INSERTED.*
            WHERE id = @id AND status <> 'done'
        `);
    return result.recordset[0];
};

module.exports = {
    createJob,
    getJobsByUserId,
    getJobById,
    deleteJob,
    getAllOpenJobs,
    acceptJob,
    getJobsByWorkerId,
    updateJobStatus,
    updateJob,
};
