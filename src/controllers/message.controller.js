const { sql, getPool } = require("../config/db");
const { loadSqlQueries } = require("../config/sqlLoader");
const { sendToUsers } = require("../realtime/wsHub");

const messageSql = loadSqlQueries("messages.sql");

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
      .query(messageSql.listConversations);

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

    const hasJobFilter = Number.isInteger(jobId) && jobId > 0;
    if (hasJobFilter) {
      request.input("jobId", sql.Int, jobId);
    }

    const result = await request.query(
      hasJobFilter ? messageSql.getThreadByJob : messageSql.getThreadAll,
    );

    const peerRes = await pool
      .request()
      .input("peerId", sql.Int, peerId)
      .query(messageSql.getPeerInfo);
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
      .query(messageSql.insertMessage);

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
