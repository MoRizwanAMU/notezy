// backend/server.js
const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const multer = require("multer");
const path = require("path");
const fs = require("fs");
const { PDFDocument } = require("pdf-lib");

const app = express();
const PORT = 5000;

app.use(cors());
app.use(express.json());
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

const uploadDir = "./uploads";
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir);
}

mongoose
  .connect("mongodb://127.0.0.1:27017/mechanicLog")
  .then(() => console.log("MongoDB Connected"))
  .catch((err) => console.log("DB Error:", err));

// --- SCHEMAS ---
const CounterSchema = new mongoose.Schema({ id: String, seq: Number });
const Counter = mongoose.model("Counter", CounterSchema);

const JobSchema = new mongoose.Schema({
  jobId: { type: Number, unique: true },
  carModel: String,
  numberPlate: String,
  chassisNumber: String,
  ownerName: String,
  repairNotes: String,
  totalCost: { type: Number, default: 0 },
  paidAmount: { type: Number, default: 0 },

  imagePath: String, // Main Car Photo
  partsImages: [String], // NEW: Array for Multiple Parts Photos

  date: { type: Date, default: Date.now },
});
const Job = mongoose.model("Job", JobSchema);

const ManualSchema = new mongoose.Schema({
  title: String,
  category: String,
  filePath: String,
  date: { type: Date, default: Date.now },
});
const Manual = mongoose.model("Manual", ManualSchema);

// --- MULTER CONFIG (Multiple Files Support) ---
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, "uploads/"),
  filename: (req, file, cb) =>
    cb(
      null,
      Date.now() +
        "-" +
        Math.round(Math.random() * 1e9) +
        path.extname(file.originalname),
    ),
});
const upload = multer({ storage: storage });

// Define Upload Fields
const cpUpload = upload.fields([
  { name: "carImage", maxCount: 1 }, // Main Photo (1)
  { name: "partsImages", maxCount: 10 }, // Parts Photos (Max 10)
]);

// --- ROUTES ---

app.get("/api/jobs", async (req, res) => {
  const jobs = await Job.find().sort({ date: -1 });
  res.json(jobs);
});

// CREATE JOB (With Multiple Images)
app.post("/api/jobs", cpUpload, async (req, res) => {
  try {
    const counter = await Counter.findOneAndUpdate(
      { id: "jobId" },
      { $inc: { seq: 1 } },
      { new: true, upsert: true },
    );

    // Handle Files
    const mainImg = req.files["carImage"] ? req.files["carImage"][0].path : "";
    const partsImgs = req.files["partsImages"]
      ? req.files["partsImages"].map((f) => f.path)
      : [];

    const newJob = new Job({
      ...req.body,
      jobId: counter.seq,
      imagePath: mainImg,
      partsImages: partsImgs, // Save array
    });
    await newJob.save();
    res.status(201).json(newJob);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// EDIT JOB (With Multiple Images)
app.put("/api/jobs/:id", cpUpload, async (req, res) => {
  try {
    const updateData = req.body;

    // Update Main Image if uploaded
    if (req.files["carImage"]) {
      updateData.imagePath = req.files["carImage"][0].path;
    }

    // Update Parts Images (Append new ones to existing logic could be complex, for now we Replace or Add)
    // Yahan hum naye photos ko database mein update kar rahe hain
    if (req.files["partsImages"]) {
      const newPaths = req.files["partsImages"].map((f) => f.path);
      // Agar purani photos bhi rakhni hain toh frontend se bhejna padega,
      // abhi ke liye hum assume karte hain naye upload hue toh wahi save honge ya append honge.
      // Simple logic: Agar naye upload kiye, toh replace/add (Logic: New Overwrites or Appends via $push in Mongo is better, but simple update here)
      updateData.partsImages = newPaths;
    }

    const updatedJob = await Job.findByIdAndUpdate(req.params.id, updateData, {
      new: true,
    });
    res.json(updatedJob);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete("/api/jobs/:id", async (req, res) => {
  try {
    await Job.findByIdAndDelete(req.params.id);
    res.json({ message: "Deleted" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ... (Manual Routes Same Rahenge) ...
app.get("/api/manuals", async (req, res) => {
  const manuals = await Manual.find().sort({ date: -1 });
  res.json(manuals);
});
app.post("/api/manuals", upload.single("pdfFile"), async (req, res) => {
  try {
    const newManual = new Manual({
      ...req.body,
      filePath: req.file ? req.file.path : "",
    });
    await newManual.save();
    res.status(201).json(newManual);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});
app.put("/api/manuals/:id", upload.single("pdfFile"), async (req, res) => {
  try {
    const updateData = req.body;
    if (req.file) updateData.filePath = req.file.path;
    const updated = await Manual.findByIdAndUpdate(req.params.id, updateData, {
      new: true,
    });
    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});
app.delete("/api/manuals/:id", async (req, res) => {
  try {
    await Manual.findByIdAndDelete(req.params.id);
    res.json({ message: "Deleted" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});
app.post(
  "/api/manuals/:id/merge",
  upload.single("pdfFile"),
  async (req, res) => {
    try {
      const manual = await Manual.findById(req.params.id);
      if (!manual) return res.status(404).json({ error: "Manual not found" });
      const existingPdfBytes = fs.readFileSync(manual.filePath);
      const existingPdfDoc = await PDFDocument.load(existingPdfBytes);
      const newPdfBytes = fs.readFileSync(req.file.path);
      const newPdfDoc = await PDFDocument.load(newPdfBytes);
      const copiedPages = await existingPdfDoc.copyPages(
        newPdfDoc,
        newPdfDoc.getPageIndices(),
      );
      copiedPages.forEach((page) => existingPdfDoc.addPage(page));
      const mergedPdfBytes = await existingPdfDoc.save();
      fs.writeFileSync(manual.filePath, mergedPdfBytes);
      fs.unlinkSync(req.file.path);
      res.json({
        message: "PDF Merged Successfully",
        filePath: manual.filePath,
      });
    } catch (err) {
      res.status(500).json({ error: "Merge Failed: " + err.message });
    }
  },
);

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
