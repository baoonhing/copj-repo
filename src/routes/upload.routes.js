/* global __dirname, Buffer */
const express = require("express");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const router = express.Router();
const UPLOAD_DIR = path.join(__dirname, "../../uploads");

if (!fs.existsSync(UPLOAD_DIR)) {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

router.post("/", (req, res) => {
  try {
    const raw = req.body.base64 || req.body.dataUrl || "";
    if (!raw || typeof raw !== "string") {
      return res.status(400).json({ error: "Thiếu dữ liệu ảnh" });
    }

    let mimeType = req.body.mimeType || "image/jpeg";
    let base64Data = raw;
    const match = /^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/.exec(raw);
    if (match) {
      mimeType = match[1];
      base64Data = match[2];
    }

    const extMap = {
      "image/png": "png",
      "image/webp": "webp",
      "image/gif": "gif",
      "image/jpeg": "jpg",
      "image/jpg": "jpg",
    };
    const ext = extMap[mimeType.toLowerCase()] || "jpg";
    const fileName = `${Date.now()}-${crypto.randomBytes(6).toString("hex")}.${ext}`;
    const filePath = path.join(UPLOAD_DIR, fileName);

    fs.writeFileSync(filePath, Buffer.from(base64Data, "base64"));
    return res.status(201).json({ url: `/uploads/${fileName}` });
  } catch (err) {
    console.error("upload error:", err);
    return res.status(500).json({ error: "Không thể tải ảnh lên" });
  }
});

module.exports = router;
