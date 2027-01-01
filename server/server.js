require("dotenv").config();
const express = require("express");
const cors = require("cors");
const routes = require("./routes/profileRoutes");
const authRoutes = require("./routes/authRoutes");
const { HttpError } = require("./errors");
const { startReminders } = require("./tasks/sendEmail-task");

const app = express();
app.use(cors());
app.use(express.json());
app.use("/api", authRoutes);
app.use("/api", routes);

app.use((req, res) => res.status(404).json({ error: "Route not found" }));

// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  if (err instanceof HttpError) {
    return res.status(err.status).json({
      error: err.message,
      ...(err.details && { details: err.details }),
    });
  }
  if (err.type === "entity.parse.failed") {
    return res.status(400).json({ error: "Invalid JSON body" });
  }
  // MySQL errors
  switch (err.code) {
    case "ER_DUP_ENTRY":
      return res
        .status(409)
        .json({ error: "Duplicate value", detail: err.sqlMessage });
    case "ER_NO_REFERENCED_ROW_2":
    case "ER_BAD_NULL_ERROR":
    case "ER_TRUNCATED_WRONG_VALUE":
    case "ER_DATA_TOO_LONG":
    case "ER_WARN_DATA_OUT_OF_RANGE":
      return res
        .status(400)
        .json({ error: "Invalid data", detail: err.sqlMessage });
    default:
      console.error(err);
      return res.status(500).json({ error: "Internal server error" });
  }
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`API running on http://localhost:${PORT}`);
  startReminders();
});
