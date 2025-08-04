const express = require("express");
const router = express.Router();
const multer = require("multer");
const pool = require("../db");
const path = require("path");
const fs = require("fs");

// Setup disk storage for uploads
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    const uploadPath = path.join(__dirname, "..", "uploads");
    if (!fs.existsSync(uploadPath)) fs.mkdirSync(uploadPath);
    cb(null, uploadPath);
  },
  filename: function (req, file, cb) {
    const uniqueName = Date.now() + "-" + file.originalname;
    cb(null, uniqueName);
  }
});
const upload = multer({ storage });

// Submit offboarding form
router.post(
  "/requests",
  upload.fields([
    { name: "resignation_letter", maxCount: 1 },
    { name: "checklist_upload", maxCount: 1 }
  ]),
  async (req, res) => {
    console.log("--- Backend Received Offboarding Request ---");
    console.log("req.files:", req.files); 

    const data = req.body;
    console.log("req.body (form data):", data); 

    const resignationLetterFile = req.files?.resignation_letter?.[0]?.filename || null;
    const checklistUploadFile = req.files?.checklist_upload?.[0]?.filename || null;

    console.log("Extracted resignationLetterFile:", resignationLetterFile);
    console.log("Extracted checklistUploadFile:", checklistUploadFile);

    try {
      const result = await pool.query(
        `INSERT INTO offboarding_requests (
          employee_id, full_name, email, phone, department, designation, date_of_joining,
          reporting_manager, resignation_date, last_working_day, reason, notice_served,
          working_hours, satisfaction_rating, reason_change, exit_feedback, suggestions,
          recommend, exit_type, final_approval, offboarding_date, assets,
          it_clearance, finance_clearance, admin_clearance, resignation_letter, status
        ) VALUES (
          $1, $2, $3, $4, $5, $6, $7,
          $8, $9, $10, $11, $12,
          $13, $14, $15, $16, $17,
          $18, $19, $20, $21, $22,
          $23, $24, $25, $26, $27
        ) RETURNING *`,
        [
          data.employee_id,
          data.full_name,
          data.email,
          data.phone,
          data.department,
          data.designation,
          data.date_of_joining,
          data.reporting_manager,
          data.resignation_date,
          data.last_working_day,
          data.reason,
          data.notice_served,
          data.working_hours,
          data.satisfaction_rating,
          data.reason_change,
          data.feedback, 
          data.suggestions,
          data.recommend,
          data.exit_type,
          data.final_approval === "true",
          data.offboarding_date,
          data.assets ? JSON.parse(data.assets) : null,
          data.it_clearance,
          data.finance_clearance,
          data.admin_clearance,
          resignationLetterFile, 
          "Pending"
        ]
      );
      res.status(201).json(result.rows[0]);
    } catch (err) {
      console.error("❌ Insert error:", err.message);
      res.status(500).json({ error: err.message });
    }
  }
);

// Get all offboarding requests (HR side)
router.get("/requests", async (req, res) => {
  try {
    const result = await pool.query("SELECT * FROM offboarding_requests ORDER BY id DESC");
    res.json(result.rows);
  } catch (err) {
    console.error("❌ Fetch error:", err.message);
    res.status(500).json({ error: err.message });
  }
});

// Get offboarding request by employee ID (employee side)
router.get("/requests/:employee_id", async (req, res) => {
  const { employee_id } = req.params;
  try {
    const result = await pool.query(
      "SELECT * FROM offboarding_requests WHERE employee_id = $1",
      [employee_id]
    );
    if (result.rows.length === 0) return res.status(404).json({ error: "Not found" });
    res.json(result.rows[0]);
  } catch (err) {
    console.error("❌ Fetch by ID error:", err.message);
    res.status(500).json({ error: err.message });
  }
});

// Approve / Reject a request
router.patch("/requests/:id", async (req, res) => {
  const { id } = req.params;
  const { status } = req.body;
  try {
    const result = await pool.query(
      "UPDATE offboarding_requests SET status = $1 WHERE id = $2 RETURNING *",
      [status, id]
    );
    if (result.rowCount === 0) return res.status(404).json({ error: "Not found" });
    res.json({ message: "Status updated", request: result.rows[0] });
  } catch (err) {
    console.error("❌ Patch error:", err.message);
    res.status(500).json({ error: err.message });
  }
});

// Delete a specific request
router.delete("/requests/:id", async (req, res) => {
  const { id } = req.params;
  try {
    const result = await pool.query("DELETE FROM offboarding_requests WHERE id = $1 RETURNING *", [id]);
    if (result.rowCount === 0) return res.status(404).json({ error: "Not found" });
    res.json({ message: "Deleted", deleted: result.rows[0] });
  } catch (err) {
    console.error("❌ Delete error:", err.message);
    res.status(500).json({ error: err.message });
  }
});

// Delete all requests
router.delete("/requests", async (req, res) => {
  try {
    await pool.query("DELETE FROM offboarding_requests");
    res.json({ message: "All cleared" });
  } catch (err) {
    console.error("❌ Clear all error:", err.message);
    res.status(500).json({ error: err.message });
  }
});

// ===== HR INTERVIEW ROUTES =====

// POST interview
router.post("/interviews", async (req, res) => {
  const { employee_id, interview_date, interviewer_name, mode, notes } = req.body;
  try {
    const result = await pool.query(
      `INSERT INTO hr_interviews (employee_id, interview_date, interviewer_name, mode, notes)
       VALUES ($1, $2, $3, $4, $5) RETURNING *`,
      [employee_id, interview_date, interviewer_name, mode, notes]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error("❌ Interview insert error:", err.message);
    res.status(500).json({ error: err.message });
  }
});

// GET interview by employee ID
router.get("/interviews/:employee_id", async (req, res) => {
  const { employee_id } = req.params;
  try {
    const result = await pool.query(
      "SELECT * FROM hr_interviews WHERE employee_id = $1",
      [employee_id]
    );
    if (result.rows.length === 0) return res.status(404).json({ error: "Not found" });
    res.json(result.rows[0]);
  } catch (err) {
    console.error("❌ Interview fetch error:", err.message);
    res.status(500).json({ error: err.message });
  }
});

// ===== FINAL SUMMARY ROUTES =====

// POST final summary
router.post("/summary", async (req, res) => {
  const { employee_id, final_feedback, clearance_status, exit_remarks } = req.body;
  try {
    const result = await pool.query(
      `INSERT INTO final_exit_summary (employee_id, final_feedback, clearance_status, exit_remarks)
       VALUES ($1, $2, $3, $4) RETURNING *`,
      [employee_id, final_feedback, clearance_status, exit_remarks]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error("❌ Summary insert error:", err.message);
    res.status(500).json({ error: err.message });
  }
});

// GET summary by employee ID
router.get("/summary/:employee_id", async (req, res) => {
  const { employee_id } = req.params;
  try {
    const result = await pool.query(
      "SELECT * FROM final_exit_summary WHERE employee_id = $1",
      [employee_id]
    );
    if (result.rows.length === 0) return res.status(404).json({ error: "Not found" });
    res.json(result.rows[0]);
  } catch (err) {
    console.error("❌ Summary fetch error:", err.message);
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;