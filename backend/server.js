// backend/server.js
require("dotenv").config();
const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const multer = require("multer");
const cloudinary = require("cloudinary").v2;
const { CloudinaryStorage } = require("multer-storage-cloudinary");

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

// --- 1. MONGODB CONNECTION ---
mongoose
  .connect(process.env.MONGO_URI || "mongodb://127.0.0.1:27017/mechanicLog")
  .then(() => console.log("✅ MongoDB Connected"))
  .catch((err) => console.log("❌ DB Error:", err));

// --- 2. CLOUDINARY CONFIG ---
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

// --- 3. MULTER STORAGE (Universal for Images, Videos, PDFs) ---
const storage = new CloudinaryStorage({
  cloudinary: cloudinary,
  params: async (req, file) => {
    return {
      folder: "mechanic_notes_files",
      resource_type: "auto",
      allowed_formats: ["jpg", "png", "jpeg", "pdf", "mp4", "mov", "avi"],
    };
  },
});
const upload = multer({ storage: storage });

// --- 4. DATABASE SCHEMAS (Only Notes) ---

// Note Contacts (List of Cars)
const NoteContactSchema = new mongoose.Schema({
  name: String, // Car Name or Customer Name
  lastMessage: String,
  timestamp: { type: Date, default: Date.now },
});
const NoteContact = mongoose.model("NoteContact", NoteContactSchema);

// Note Messages (Chat History)
const NoteMessageSchema = new mongoose.Schema({
  contactId: mongoose.Schema.Types.ObjectId,
  type: { type: String, enum: ["text", "image", "video", "pdf"] },
  content: String, // Text message or File URL
  fileName: String, // Only for PDFs/Files
  timestamp: { type: Date, default: Date.now },
});
const NoteMessage = mongoose.model("NoteMessage", NoteMessageSchema);

// --- 5. API ROUTES (Notes Only) ---

app.get("/", (req, res) => res.send("Masood Log (Notes Only) Running! 🚀"));

// 1. Get Contact List
app.get("/api/notes/contacts", async (req, res) => {
  try {
    const contacts = await NoteContact.find().sort({ timestamp: -1 });
    res.json(contacts);
  } catch (err) {
    res.status(500).json(err);
  }
});

// 2. Add New Contact (New Car Chat)
app.post("/api/notes/contacts", async (req, res) => {
  try {
    const newContact = new NoteContact({
      name: req.body.name,
      lastMessage: "Tap to start notes",
    });
    await newContact.save();
    res.json(newContact);
  } catch (err) {
    res.status(500).json(err);
  }
});

// 3. Delete Contact & Messages
app.delete("/api/notes/contacts/:id", async (req, res) => {
  try {
    await NoteContact.findByIdAndDelete(req.params.id);
    await NoteMessage.deleteMany({ contactId: req.params.id });
    res.json({ success: true });
  } catch (err) {
    res.status(500).json(err);
  }
});

// 4. Rename Contact
app.put("/api/notes/contacts/:id", async (req, res) => {
  try {
    const updated = await NoteContact.findByIdAndUpdate(
      req.params.id,
      { name: req.body.name },
      { new: true },
    );
    res.json(updated);
  } catch (err) {
    res.status(500).json(err);
  }
});

// 5. Get Chat Messages
app.get("/api/notes/messages/:contactId", async (req, res) => {
  try {
    const messages = await NoteMessage.find({
      contactId: req.params.contactId,
    }).sort({ timestamp: 1 });
    res.json(messages);
  } catch (err) {
    res.status(500).json(err);
  }
});

// 6. Send Message (Handles Text, Image, Video, PDF)
app.post(
  "/api/notes/messages/:contactId",
  upload.single("file"),
  async (req, res) => {
    try {
      const { type, content } = req.body;
      let finalContent = content;
      let fileName = "";

      if (req.file) {
        finalContent = req.file.path;
        fileName = req.file.originalname;
      }

      const newMessage = new NoteMessage({
        contactId: req.params.contactId,
        type: type,
        content: finalContent,
        fileName: fileName,
      });

      await newMessage.save();

      let previewText = type === "text" ? content : `📷 Sent a ${type}`;
      await NoteContact.findByIdAndUpdate(req.params.contactId, {
        lastMessage: previewText,
        timestamp: Date.now(),
      });

      res.json(newMessage);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  },
);

// 7. Delete Single Message
app.delete("/api/notes/messages/:id", async (req, res) => {
  try {
    await NoteMessage.findByIdAndDelete(req.params.id);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json(err);
  }
});

// 8. Clear All Chat
app.delete("/api/notes/clear/:contactId", async (req, res) => {
  try {
    await NoteMessage.deleteMany({ contactId: req.params.contactId });
    await NoteContact.findByIdAndUpdate(req.params.contactId, {
      lastMessage: "Chat cleared",
    });
    res.json({ success: true });
  } catch (err) {
    res.status(500).json(err);
  }
});

// --- START SERVER ---
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
