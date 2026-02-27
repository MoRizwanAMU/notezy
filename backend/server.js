require("dotenv").config();
const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const multer = require("multer");
const cloudinary = require("cloudinary").v2;
const { CloudinaryStorage } = require("multer-storage-cloudinary");

const app = express();

// --- MIDDLEWARE ---
app.use(cors());
app.use(express.json());

// --- MONGODB CONNECTION ---
// Vercel par MONGO_URI environment variable hona chahiye (Atlas wala link)
const mongoURI = process.env.MONGO_URI;

if (!mongoURI) {
  console.error("❌ MONGO_URI is missing in environment variables!");
}

mongoose
  .connect(mongoURI)
  .then(() => console.log("✅ MongoDB Connected"))
  .catch((err) => console.log("❌ DB Error:", err.message));

// --- CLOUDINARY CONFIG ---
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

// --- STORAGE CONFIG ---
const storage = new CloudinaryStorage({
  cloudinary: cloudinary,
  params: {
    folder: "mechanic_notes",
    resource_type: "auto",
    allowed_formats: ["jpg", "png", "jpeg", "pdf", "mp4", "mov"],
  },
});
const upload = multer({ storage: storage });

// --- SCHEMAS ---
const NoteContact = mongoose.model(
  "NoteContact",
  new mongoose.Schema({
    name: String,
    lastMessage: { type: String, default: "New chat started" },
    timestamp: { type: Date, default: Date.now },
  }),
);

const NoteMessage = mongoose.model(
  "NoteMessage",
  new mongoose.Schema({
    contactId: mongoose.Schema.Types.ObjectId,
    type: {
      type: String,
      enum: ["text", "image", "video", "pdf"],
      default: "text",
    },
    content: String,
    fileName: String,
    timestamp: { type: Date, default: Date.now },
  }),
);

// --- ROUTES ---

app.get("/", (req, res) => res.send("Notezy Backend is Live on Vercel! 🚀"));

// Get All Cars
app.get("/api/notes/contacts", async (req, res) => {
  try {
    const contacts = await NoteContact.find().sort({ timestamp: -1 });
    res.json(contacts);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Add New Car
app.post("/api/notes/contacts", async (req, res) => {
  try {
    const newContact = new NoteContact({ name: req.body.name });
    await newContact.save();
    res.json(newContact);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Delete Car
app.delete("/api/notes/contacts/:id", async (req, res) => {
  try {
    await NoteContact.findByIdAndDelete(req.params.id);
    await NoteMessage.deleteMany({ contactId: req.params.id });
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Rename Car
app.put("/api/notes/contacts/:id", async (req, res) => {
  try {
    const updated = await NoteContact.findByIdAndUpdate(
      req.params.id,
      { name: req.body.name },
      { new: true },
    );
    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get Messages
app.get("/api/notes/messages/:contactId", async (req, res) => {
  try {
    const messages = await NoteMessage.find({
      contactId: req.params.contactId,
    }).sort({ timestamp: 1 });
    res.json(messages);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Send Message
app.post(
  "/api/notes/messages/:contactId",
  upload.single("file"),
  async (req, res) => {
    try {
      const { type, content } = req.body;
      const newMessage = new NoteMessage({
        contactId: req.params.contactId,
        type: type || (req.file ? "image" : "text"),
        content: req.file ? req.file.path : content,
        fileName: req.file ? req.file.originalname : "",
      });
      await newMessage.save();

      await NoteContact.findByIdAndUpdate(req.params.contactId, {
        lastMessage: type === "text" ? content : `Sent a ${type}`,
        timestamp: Date.now(),
      });

      res.json(newMessage);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  },
);

// Delete Single Message
app.delete("/api/notes/messages/:id", async (req, res) => {
  try {
    await NoteMessage.findByIdAndDelete(req.params.id);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// --- EXPORT FOR VERCEL ---
// Vercel serverless functions ke liye listen() ki jagah export zaroori hai
module.exports = app;

// Local testing ke liye (Optional)
if (process.env.NODE_ENV !== "production") {
  const PORT = process.env.PORT || 5000;
  app.listen(PORT, () => console.log(`Local server on port ${PORT}`));
}
