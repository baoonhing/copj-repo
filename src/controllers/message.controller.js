const { sql, getPool } = require("../config/db");
const { sendToUsers } = require("../realtime/wsHub");

// GET /api/messages/conversations/:userId
const listConversations = async (req, res) => {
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
        WITH Ranked AS (
          SELECT
            m.id,
            m.sender_id,
            m.receiver_id,
            m.job_id,
            m.content,
            m.created_at,
            CASE WHEN m.sender_id = @userId THEN m.receiver_id ELSE m.sender_id END AS peer_id,
            ROW_NUMBER() OVER (
              PARTITION BY CASE WHEN m.sender_id = @userId THEN m.receiver_id ELSE m.sender_id END
              ORDER BY m.created_at DESC, m.id DESC
            ) AS rn
          FROM Messages m
          WHERE m.sender_id = @userId OR m.receiver_id = @userId
        )
        SELECT
          r.id,
          r.peer_id,
          r.job_id,
          r.content AS last_message,
          r.created_at,
          r.sender_id,
          u.full_name AS peer_name,
          u.cccd AS peer_cccd,
          j.title AS job_title
        FROM Ranked r
        INNER JOIN Users u ON u.id = r.peer_id
        LEFT JOIN Jobs j ON j.id = r.job_id
        WHERE r.rn = 1
        ORDER BY r.created_at DESC, r.id DESC
      `);

    const conversations = result.recordset.map((r) => ({
      id: String(r.peer_id),
      peerId: r.peer_id,
      name: r.peer_name,
      verified: Boolean(r.peer_cccd && String(r.peer_cccd).trim().length > 0),
      jobId: r.job_id ?? null,
      jobTitle: r.job_title || null,
      lastMessage: r.last_message,
      createdAt: r.created_at,
      fromMe: r.sender_id === userId,
    }));

    return res.status(200).json({ conversations });
  } catch (err) {
    console.error("listConversations error:", err);
    return res.status(500).json({ error: "Không thể tải danh sách hội thoại" });
  }
};

// GET /api/messages/thread?userId=1&peerId=2&jobId=3
const getThread = async (req, res) => {
  try {
    const userId = Number(req.query.userId);
    const peerId = Number(req.query.peerId);
    const jobId = req.query.jobId ? Number(req.query.jobId) : null;

    if (!Number.isInteger(userId) || !Number.isInteger(peerId) || userId <= 0 || peerId <= 0) {
      return res.status(400).json({ error: "Thiếu userId hoặc peerId hợp lệ" });
    }

    const pool = await getPool();
    const request = pool
      .request()
      .input("userId", sql.Int, userId)
      .input("peerId", sql.Int, peerId);

    let whereJob = "";
    if (Number.isInteger(jobId) && jobId > 0) {
      request.input("jobId", sql.Int, jobId);
      whereJob = "AND (m.job_id = @jobId OR m.job_id IS NULL)";
    }

    const result = await request.query(`
      SELECT
        m.id,
        m.sender_id,
        m.receiver_id,
        m.job_id,
        m.content,
        m.created_at,
        s.full_name AS sender_name,
        r.full_name AS receiver_name
      FROM Messages m
      INNER JOIN Users s ON s.id = m.sender_id
      INNER JOIN Users r ON r.id = m.receiver_id
      WHERE ((m.sender_id = @userId AND m.receiver_id = @peerId)
          OR (m.sender_id = @peerId AND m.receiver_id = @userId))
      ${whereJob}
      ORDER BY m.created_at ASC, m.id ASC
    `);

    const peerRes = await pool
      .request()
      .input("peerId", sql.Int, peerId)
      .query("SELECT id, full_name, cccd FROM Users WHERE id = @peerId");
    const peerRow = peerRes.recordset[0];

    return res.status(200).json({
      peer: peerRow
        ? {
            id: peerRow.id,
            name: peerRow.full_name,
            verified: Boolean(peerRow.cccd && String(peerRow.cccd).trim().length > 0),
          }
        : null,
      messages: result.recordset,
    });
  } catch (err) {
    console.error("getThread error:", err);
    return res.status(500).json({ error: "Không thể tải tin nhắn" });
  }
};

// POST /api/messages
const sendMessage = async (req, res) => {
  try {
    const senderId = Number(req.body.sender_id);
    const receiverId = Number(req.body.receiver_id);
    const jobId = req.body.job_id ? Number(req.body.job_id) : null;
    const content = (req.body.content || "").trim();

    if (!Number.isInteger(senderId) || !Number.isInteger(receiverId) || senderId <= 0 || receiverId <= 0) {
      return res.status(400).json({ error: "Thiếu thông tin người gửi hoặc người nhận" });
    }
    if (senderId === receiverId) {
      return res.status(400).json({ error: "Không thể tự nhắn tin cho chính mình" });
    }
    if (!content) {
      return res.status(400).json({ error: "Nội dung tin nhắn không được để trống" });
    }

    const pool = await getPool();
    const inserted = await pool
      .request()
      .input("sender_id", sql.Int, senderId)
      .input("receiver_id", sql.Int, receiverId)
      .input("job_id", sql.Int, jobId)
      .input("content", sql.NVarChar(sql.MAX), content)
      .query(`
        INSERT INTO Messages (sender_id, receiver_id, job_id, content)
        OUTPUT INSERTED.*
        VALUES (@sender_id, @receiver_id, @job_id, @content)
      `);

    const msg = inserted.recordset[0];
    sendToUsers([senderId, receiverId], "message:new", { message: msg });
    return res.status(201).json({ message: msg });
  } catch (err) {
    console.error("sendMessage error:", err);
    return res.status(500).json({ error: "Không thể gửi tin nhắn" });
  }
};

module.exports = {
  listConversations,
  getThread,
  sendMessage,
};
