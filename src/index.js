require("dotenv").config();
require("./config/db");
const express = require("express");
const cors = require("cors");
const app = express();

// Middlewares
app.use(express.json({ limit: "20mb" }));
app.use(express.urlencoded({ extended: true, limit: "20mb" }));
app.use(cors());

// Routes
app.get("/", (req, res) => {
    res.send("<h1 style='text-align: center; font-size: 50px'>Hello World!</h1>");
});

app.use("/api/user", require("./routes/user.routes"));
app.use("/api/jobs", require("./routes/job.routes"));
app.use("/api/messages", require("./routes/message.routes"));
app.use("/api/notifications", require("./routes/notification.routes"));
app.use("/api/feedbacks", require("./routes/feedback.routes"));

// Error Handling Middleware
app.use((err, req, res, next) => {
    console.error(err.stack);
    res.status(500).send("Internal Server Error");
});

// Start the server
const port = process.env.PORT || 5000;
app.listen(port, () => {
    console.log(`Server is running on port ${port}`);
});
