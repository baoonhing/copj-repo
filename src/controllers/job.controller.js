const { sql, getPool } = require("../config/db");
const { broadcast } = require("../realtime/wsHub");

function parseImages(raw) {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function mapJobRow(row) {
  return {
    id: row.id,
    user_id: row.user_id,
    worker_id: row.worker_id ?? null,
    title: row.title,
    location: row.location || "",
    reward: Number(row.reward || 0),
    job_type: row.job_type || "Khác",
    time_option: row.time_option || "",
    description: row.description || "",
    status: row.status || "pending",
    created_at: row.created_at,
    experience: row.experience || null,
    images: parseImages(row.images),
    hidden_by_poster: Boolean(row.hidden_by_poster),
    poster_name: row.poster_name || "Người dùng",
    poster_phone: row.poster_phone || "",
    poster_verified: Boolean(row.poster_cccd && String(row.poster_cccd).trim().length > 0),
    poster_jobs_done: Number(row.poster_jobs_done || 0),
    worker_name: row.worker_name || null,
    worker_phone: row.worker_phone || null,
  };
}

const JOB_SELECT_QUERY = `
  SELECT
    j.*,
    u.full_name AS poster_name,
    u.phone AS poster_phone,
    u.cccd AS poster_cccd,
    (SELECT COUNT(*) FROM Jobs j2 WHERE j2.worker_id = u.id AND j2.status = 'done') AS poster_jobs_done,
    w.full_name AS worker_name,
    w.phone AS worker_phone
  FROM Jobs j
  INNER JOIN Users u ON j.user_id = u.id
  LEFT JOIN Users w ON j.worker_id = w.id
`;

async function fetchJobById(pool, id) {
  const res = await pool
    .request()
    .input("id", sql.Int, id)
    .query(`${JOB_SELECT_QUERY} WHERE j.id = @id`);
  return res.recordset.length > 0 ? mapJobRow(res.recordset[0]) : null;
}

// GET /api/jobs
const listJobs = async (req, res) => {
  try {
    const pool = await getPool();
    const result = await pool.request().query(`
      ${JOB_SELECT_QUERY}
      WHERE ISNULL(j.hidden_by_poster, 0) = 0
      ORDER BY j.created_at DESC, j.id DESC
    `);

    return res.status(200).json({ jobs: result.recordset.map(mapJobRow) });
  } catch (err) {
    console.error("listJobs error:", err);
    return res.status(500).json({ error: "Không thể tải danh sách công việc" });
  }
};

// GET /api/jobs/revenue/:userId
const getRevenueByUser = async (req, res) => {
  try {
    const userId = Number(req.params.userId);
    if (!Number.isInteger(userId) || userId <= 0) {
      return res.status(400).json({ error: "ID người dùng không hợp lệ" });
    }

    const pool = await getPool();
    const result = await pool
      .request()
      .input("userId", sql.Int, userId)
      .query(`
        SELECT id, title, reward, job_type, created_at
        FROM Jobs
        WHERE worker_id = @userId AND status = 'done'
        ORDER BY created_at DESC, id DESC
      `);

    const rows = result.recordset;
    const now = new Date();
    const curYear = now.getFullYear();
    const curMonth = now.getMonth();
    const prevDate = new Date(curYear, curMonth - 1, 1);
    const prevYear = prevDate.getFullYear();
    const prevMonth = prevDate.getMonth();

    let total = 0;
    let thisMonth = 0;
    let lastMonth = 0;

    // Build last 5 calendar months for chart
    const monthBuckets = [];
    for (let offset = 4; offset >= 0; offset -= 1) {
      const d = new Date(curYear, curMonth - offset, 1);
      monthBuckets.push({
        year: d.getFullYear(),
        month: d.getMonth(),
        label: `T${d.getMonth() + 1}`,
        value: 0,
      });
    }

    const transactions = rows.map((row) => {
      const amount = Number(row.reward || 0);
      total += amount;

      const dt = row.created_at ? new Date(row.created_at) : now;
      if (dt.getFullYear() === curYear && dt.getMonth() === curMonth) {
        thisMonth += amount;
      } else if (dt.getFullYear() === prevYear && dt.getMonth() === prevMonth) {
        lastMonth += amount;
      }

      const bucket = monthBuckets.find(
        (b) => b.year === dt.getFullYear() && b.month === dt.getMonth(),
      );
      if (bucket) {
        bucket.value += amount;
      }

      const typeMap = {
        "Khẩn cấp": "Urgency",
        "Thú cưng": "Pet",
        "Dọn dẹp": "Cleaning",
        "Chuyển đồ": "Moving",
        "Khác": "More",
      };

      return {
        id: row.id,
        type: typeMap[row.job_type] || "More",
        title: `Hoàn thành: ${row.title}`,
        time: dt.toLocaleString("vi-VN", {
          day: "2-digit",
          month: "2-digit",
          year: "numeric",
          hour: "2-digit",
          minute: "2-digit",
        }),
        amount,
        code: `GD${String(row.id).padStart(6, "0")}`,
      };
    });

    const maxBucketVal = Math.max(...monthBuckets.map((b) => b.value), 0);
    const chart = monthBuckets.map((b) => ({
      label: b.label,
      value: b.value,
      height: maxBucketVal > 0 ? Math.max(4, Math.round((b.value / maxBucketVal) * 96)) : 4,
    }));

    const growth =
      lastMonth > 0
        ? Math.round(((thisMonth - lastMonth) / lastMonth) * 100)
        : thisMonth > 0
          ? 100
          : 0;

    return res.status(200).json({
      total,
      growth,
      thisMonth,
      jobsDone: rows.length,
      chart,
      transactions,
    });
  } catch (err) {
    console.error("getRevenueByUser error:", err);
    return res.status(500).json({ error: "Không thể tải dữ liệu doanh thu" });
  }
};

// GET /api/jobs/:id
const getJobById = async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: "ID công việc không hợp lệ" });
    }
    const pool = await getPool();
    const job = await fetchJobById(pool, id);
    if (!job) {
      return res.status(404).json({ error: "Không tìm thấy công việc" });
    }
    return res.status(200).json({ job });
  } catch (err) {
    console.error("getJobById error:", err);
    return res.status(500).json({ error: "Không thể tải chi tiết công việc" });
  }
};

// POST /api/jobs
const createJob = async (req, res) => {
  try {
    const userId = Number(req.body.user_id);
    const title = (req.body.title || "").trim();
    const location = (req.body.location || "").trim() || null;
    const reward = Math.round(Number(req.body.reward || 0));
    const jobType = (req.body.job_type || "Khác").trim();
    const timeOption = (req.body.time_option || "").trim() || null;
    const description = (req.body.description || "").trim() || null;
    const experience = (req.body.experience || "").trim() || null;
    const imagesArr = Array.isArray(req.body.images) ? req.body.images : [];
    const imagesJson = imagesArr.length > 0 ? JSON.stringify(imagesArr) : null;

    if (!Number.isInteger(userId) || userId <= 0) {
      return res.status(400).json({ error: "Thiếu thông tin người đăng (user_id)" });
    }
    if (!title) {
      return res.status(400).json({ error: "Vui lòng nhập tiêu đề công việc" });
    }
    if (!Number.isFinite(reward) || reward <= 0) {
      return res.status(400).json({ error: "Thù lao phải lớn hơn 0" });
    }

    const pool = await getPool();
    const inserted = await pool
      .request()
      .input("user_id", sql.Int, userId)
      .input("title", sql.NVarChar(200), title)
      .input("location", sql.NVarChar(255), location)
      .input("reward", sql.Int, reward)
      .input("job_type", sql.NVarChar(50), jobType)
      .input("time_option", sql.NVarChar(50), timeOption)
      .input("description", sql.NVarChar(sql.MAX), description)
      .input("experience", sql.NVarChar(100), experience)
      .input("images", sql.NVarChar(sql.MAX), imagesJson)
      .query(`
        INSERT INTO Jobs (
          user_id, title, location, reward, job_type, time_option,
          description, status, experience, images, hidden_by_poster
        )
        OUTPUT INSERTED.id
        VALUES (
          @user_id, @title, @location, @reward, @job_type, @time_option,
          @description, 'pending', @experience, @images, 0
        )
      `);

    const job = await fetchJobById(pool, inserted.recordset[0].id);
    broadcast("jobs:changed", { action: "created", job });
    return res.status(201).json({ job });
  } catch (err) {
    console.error("createJob error:", err);
    return res.status(500).json({ error: "Không thể đăng công việc" });
  }
};

// PUT /api/jobs/:id
const updateJob = async (req, res) => {
  try {
    const id = Number(req.params.id);
    const userId = Number(req.body.user_id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: "ID công việc không hợp lệ" });
    }

    const pool = await getPool();
    const existing = await fetchJobById(pool, id);
    if (!existing) {
      return res.status(404).json({ error: "Không tìm thấy công việc" });
    }
    if (userId && existing.user_id !== userId) {
      return res.status(403).json({ error: "Bạn không có quyền sửa bài đăng này" });
    }

    const title = (req.body.title ?? existing.title).trim();
    const location = (req.body.location ?? existing.location).trim() || null;
    const reward = Math.round(Number(req.body.reward ?? existing.reward));
    const jobType = (req.body.job_type ?? existing.job_type).trim();
    const timeOption = (req.body.time_option ?? existing.time_option).trim() || null;
    const description = (req.body.description ?? existing.description).trim() || null;
    const imagesArr = Array.isArray(req.body.images) ? req.body.images : existing.images;
    const imagesJson = imagesArr.length > 0 ? JSON.stringify(imagesArr) : null;

    await pool
      .request()
      .input("id", sql.Int, id)
      .input("title", sql.NVarChar(200), title)
      .input("location", sql.NVarChar(255), location)
      .input("reward", sql.Int, reward)
      .input("job_type", sql.NVarChar(50), jobType)
      .input("time_option", sql.NVarChar(50), timeOption)
      .input("description", sql.NVarChar(sql.MAX), description)
      .input("images", sql.NVarChar(sql.MAX), imagesJson)
      .query(`
        UPDATE Jobs
        SET title = @title,
            location = @location,
            reward = @reward,
            job_type = @job_type,
            time_option = @time_option,
            description = @description,
            images = @images
        WHERE id = @id
      `);

    const job = await fetchJobById(pool, id);
    broadcast("jobs:changed", { action: "updated", job });
    return res.status(200).json({ job });
  } catch (err) {
    console.error("updateJob error:", err);
    return res.status(500).json({ error: "Không thể cập nhật công việc" });
  }
};

// PATCH /api/jobs/:id/status
const transitionJobStatus = async (req, res) => {
  try {
    const id = Number(req.params.id);
    const actorId = Number(req.body.user_id);
    const action = req.body.action;

    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: "ID công việc không hợp lệ" });
    }
    if (!Number.isInteger(actorId) || actorId <= 0) {
      return res.status(400).json({ error: "Thiếu thông tin người thực hiện (user_id)" });
    }

    const pool = await getPool();
    let result;

    if (action === "accept") {
      result = await pool
        .request()
        .input("id", sql.Int, id)
        .input("workerId", sql.Int, actorId)
        .query(`
          UPDATE Jobs
          SET status = 'accepted', worker_id = @workerId
          WHERE id = @id AND status = 'pending' AND user_id <> @workerId AND ISNULL(hidden_by_poster, 0) = 0
        `);
      if (result.rowsAffected[0] === 0) {
        return res.status(409).json({
          error: "Không thể nhận việc (công việc đã có người nhận, đã ẩn, hoặc là bài của chính bạn)",
        });
      }
    } else if (action === "start") {
      result = await pool
        .request()
        .input("id", sql.Int, id)
        .input("workerId", sql.Int, actorId)
        .query(`
          UPDATE Jobs
          SET status = 'doing'
          WHERE id = @id AND status = 'accepted' AND worker_id = @workerId
        `);
      if (result.rowsAffected[0] === 0) {
        return res.status(409).json({ error: "Chỉ người đã nhận việc mới có thể bắt đầu" });
      }
    } else if (action === "complete") {
      result = await pool
        .request()
        .input("id", sql.Int, id)
        .input("actorId", sql.Int, actorId)
        .query(`
          UPDATE Jobs
          SET status = 'done'
          WHERE id = @id AND status IN ('accepted', 'doing') AND (worker_id = @actorId OR user_id = @actorId)
        `);
      if (result.rowsAffected[0] === 0) {
        return res.status(409).json({ error: "Không thể đánh dấu hoàn thành công việc này" });
      }
    } else if (action === "cancel") {
      result = await pool
        .request()
        .input("id", sql.Int, id)
        .input("workerId", sql.Int, actorId)
        .query(`
          UPDATE Jobs
          SET status = 'pending', worker_id = NULL
          WHERE id = @id AND status IN ('accepted', 'doing') AND worker_id = @workerId
        `);
      if (result.rowsAffected[0] === 0) {
        return res.status(409).json({ error: "Không thể huỷ nhận việc lúc này" });
      }
    } else if (action === "negotiate") {
      const reward = Math.round(Number(req.body.reward || 0));
      if (!Number.isFinite(reward) || reward <= 0) {
        return res.status(400).json({ error: "Mức thù lao không hợp lệ" });
      }
      await pool
        .request()
        .input("id", sql.Int, id)
        .input("reward", sql.Int, reward)
        .query("UPDATE Jobs SET reward = @reward WHERE id = @id");
    } else {
      return res.status(400).json({ error: "Hành động không hợp lệ" });
    }

    const job = await fetchJobById(pool, id);
    broadcast("jobs:changed", { action, job });
    return res.status(200).json({ job });
  } catch (err) {
    console.error("transitionJobStatus error:", err);
    return res.status(500).json({ error: "Lỗi máy chủ khi cập nhật trạng thái công việc" });
  }
};

// DELETE /api/jobs/:id
const deleteJob = async (req, res) => {
  try {
    const id = Number(req.params.id);
    const userId = req.query.userId ? Number(req.query.userId) : null;
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: "ID công việc không hợp lệ" });
    }

    const pool = await getPool();
    const request = pool.request().input("id", sql.Int, id);
    let query = "UPDATE Jobs SET hidden_by_poster = 1 WHERE id = @id";
    if (userId) {
      request.input("userId", sql.Int, userId);
      query += " AND user_id = @userId";
    }
    const result = await request.query(query);
    if (result.rowsAffected[0] === 0) {
      return res.status(404).json({ error: "Không tìm thấy bài đăng hoặc bạn không có quyền xoá" });
    }

    broadcast("jobs:changed", { action: "deleted", jobId: id });
    return res.status(200).json({ deletedId: id });
  } catch (err) {
    console.error("deleteJob error:", err);
    return res.status(500).json({ error: "Không thể xoá bài đăng" });
  }
};

module.exports = {
  listJobs,
  getRevenueByUser,
  getJobById,
  createJob,
  updateJob,
  transitionJobStatus,
  deleteJob,
};
