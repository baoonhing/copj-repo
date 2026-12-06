/* global __dirname */
require("dotenv").config();
const http = require("http");
const path = require("path");
const express = require("express");
const cors = require("cors");
const { getPool } = require("./config/db");
const { initWebSocket } = require("./realtime/wsHub");

const app = express();

// Middlewares
app.use(cors());
app.use(express.json({ limit: "15mb" }));
app.use(express.urlencoded({ extended: true, limit: "15mb" }));
app.use("/uploads", express.static(path.join(__dirname, "../uploads")));

// Health & root
app.get("/", (req, res) => {
  res.send("<h1 style='text-align: center; font-size: 32px'>Co-work API Server Running</h1>");
});

app.get("/api/health", async (req, res) => {
  try {
    const pool = await getPool();
    await pool.request().query("SELECT 1 AS ok");
    res.json({ ok: true, db: process.env.DB_DATABASE || "CoworkDB" });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

// Routes
app.use("/api/user", require("./routes/user.routes"));
app.use("/api/jobs", require("./routes/job.routes"));
app.use("/api/messages", require("./routes/message.routes"));
app.use("/api/upload", require("./routes/upload.routes"));

// Error Handling Middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: "Internal Server Error" });
});

const server = http.createServer(app);
initWebSocket(server);

const port = Number(process.env.PORT || 5000);
server.listen(port, "0.0.0.0", () => {
  console.log(`Server is running on http://0.0.0.0:${port}`);
  getPool().catch((err) => {
    console.error("Initial DB connection failed:", err.message);
  });
});
