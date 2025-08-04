// index.js or server.js
require("dotenv").config();
const express = require("express");
const cors = require("cors");
const multer = require("multer");
const path = require("path");

const app = express();

// Middleware
app.use(cors());
app.use(express.json()); // For parsing application/json

// Routes
const offboardingRoutes = require("./routes/offboarding");
app.use("/offboarding", offboardingRoutes);

// File upload setup (standalone file upload if needed)
const fileStorage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, "uploads/"),
  filename: (req, file, cb) => cb(null, Date.now() + "-" + file.originalname),
});
const fileUpload = multer({ storage: fileStorage });

app.post("/upload", fileUpload.single("file"), (req, res) => {
  console.log("📁 Received file:", req.file);
  res.json({ message: "File uploaded successfully", file: req.file });
});

// Static folder for uploads (optional if you want to serve uploaded files)
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

// Start server
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`🚀 Server is running at http://localhost:${PORT}`);
});
