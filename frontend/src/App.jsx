// frontend/src/App.jsx
import React, { useState, useEffect, useRef } from "react";
import axios from "axios";
import {
  FaCamera,
  FaImages,
  FaSave,
  FaTools,
  FaCarSide,
  FaBook,
  FaFilePdf,
  FaSearch,
  FaChevronDown,
  FaCheckCircle,
  FaTrashAlt,
  FaEdit,
  FaTimes,
  FaObjectGroup,
  FaCheck,
  FaUser,
  FaExternalLinkAlt,
  FaBarcode,
  FaCalendarAlt,
  FaCogs,
  FaBolt,
} from "react-icons/fa";
import "./App.css";

// --- NEW: Masood Photo Import ---
// Apni photo ka naam yahan likhein (masood.jpg ya masood.png)
import profilePic from "./masood.jpg";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

const CAR_CATEGORIES = [
  "Wiring Diagrams",
  "Engine Control (ECU)",
  "Transmission / Gearbox",
  "ABS & Brakes",
  "Suspension & Steering",
  "AC & Heating (HVAC)",
  "Sensors & Switches",
  "Fuel System",
  "Ignition System",
  "Body Control Module (BCM)",
  "Lights & Indicators",
  "Audio, Video & Navigation",
  "Airbags (SRS)",
  "Battery & Charging",
  "Exhaust & Emission",
  "Doors, Windows & Mirrors",
  "Security & Immobilizer",
  "Dashboard & Meter",
  "Fuse Box Diagrams",
  "Service Manual (Full)",
  "Fault Codes (DTC)",
  "Other",
];

function App() {
  const [activeTab, setActiveTab] = useState("dashboard");
  const [jobs, setJobs] = useState([]);
  const [manuals, setManuals] = useState([]);
  const [jobForm, setJobForm] = useState({
    carModel: "",
    numberPlate: "",
    chassisNumber: "",
    ownerName: "",
    repairNotes: "",
    totalCost: "",
    paidAmount: "",
  });
  const [jobImage, setJobImage] = useState(null);
  const [partsFiles, setPartsFiles] = useState([]);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [partsPreviews, setPartsPreviews] = useState([]);
  const [editingJobId, setEditingJobId] = useState(null);
  const [manualForm, setManualForm] = useState({ title: "", category: "" });
  const [pdfFile, setPdfFile] = useState(null);
  const [editingManualId, setEditingManualId] = useState(null);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const dropdownRef = useRef(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [processStatus, setProcessStatus] = useState("idle");
  const [overlayText, setOverlayText] = useState("");
  const mergeInputRef = useRef(null);
  const [mergeTargetId, setMergeTargetId] = useState(null);
  const [pdfToOpen, setPdfToOpen] = useState(null);

  useEffect(() => {
    fetchJobs();
    fetchManuals();
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target))
        setIsDropdownOpen(false);
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const fetchJobs = async () => {
    try {
      const res = await axios.get(`${API_URL}/api/jobs`);
      setJobs(res.data);
    } catch (err) {
      console.error(err);
    }
  };
  const fetchManuals = async () => {
    try {
      const res = await axios.get(`${API_URL}/api/manuals`);
      setManuals(res.data);
    } catch (err) {
      console.error(err);
    }
  };
  const handleJobChange = (e) =>
    setJobForm({ ...jobForm, [e.target.name]: e.target.value });
  const handleJobImage = (e) => {
    const file = e.target.files[0];
    if (file) {
      setJobImage(file);
      setPreviewUrl(URL.createObjectURL(file));
    }
  };
  const handlePartsImages = (e) => {
    const files = Array.from(e.target.files);
    if (files.length === 0) return;
    setPartsFiles((prev) => [...prev, ...files]);
    const newPreviews = files.map((file) => URL.createObjectURL(file));
    setPartsPreviews((prev) => [...prev, ...newPreviews]);
  };
  const clearParts = () => {
    setPartsFiles([]);
    setPartsPreviews([]);
  };
  const startEditJob = (job) => {
    setJobForm({
      carModel: job.carModel,
      numberPlate: job.numberPlate,
      chassisNumber: job.chassisNumber || "",
      ownerName: job.ownerName,
      repairNotes: job.repairNotes,
      totalCost: job.totalCost,
      paidAmount: job.paidAmount,
    });
    setEditingJobId(job._id);
    const imgSrc =
      job.imagePath && job.imagePath.startsWith("http")
        ? job.imagePath
        : `${API_URL}/${job.imagePath}`;
    setPreviewUrl(job.imagePath ? imgSrc : null);
    setPartsFiles([]);
    setPartsPreviews([]);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };
  const cancelEdit = () => {
    setJobForm({
      carModel: "",
      numberPlate: "",
      chassisNumber: "",
      ownerName: "",
      repairNotes: "",
      totalCost: "",
      paidAmount: "",
    });
    setJobImage(null);
    setPartsFiles([]);
    setPreviewUrl(null);
    setPartsPreviews([]);
    setEditingJobId(null);
  };
  const submitJob = async (e) => {
    e.preventDefault();
    const successMsg = editingJobId ? "Record Updated!" : "Record Added!";
    setOverlayText("Saving...");
    setIsProcessing(true);
    setProcessStatus("loading");
    const data = new FormData();
    for (const key in jobForm) data.append(key, jobForm[key]);
    if (jobImage) data.append("carImage", jobImage);
    for (let i = 0; i < partsFiles.length; i++) {
      data.append("partsImages", partsFiles[i]);
    }
    try {
      if (editingJobId) {
        await axios.put(`${API_URL}/api/jobs/${editingJobId}`, data);
      } else {
        await axios.post(`${API_URL}/api/jobs`, data);
      }
      setOverlayText(successMsg);
      setProcessStatus("success");
      cancelEdit();
      fetchJobs();
      setTimeout(() => {
        setIsProcessing(false);
        setProcessStatus("idle");
      }, 1500);
    } catch (err) {
      setOverlayText("Error Saving");
      setProcessStatus("error");
      setTimeout(() => {
        setIsProcessing(false);
        setProcessStatus("idle");
      }, 1500);
    }
  };
  const deleteJob = async (id) => {
    if (window.confirm("Delete this job?")) {
      try {
        await axios.delete(`${API_URL}/api/jobs/${id}`);
        fetchJobs();
      } catch (err) {
        alert("Error deleting");
      }
    }
  };
  const handleManualChange = (e) =>
    setManualForm({ ...manualForm, [e.target.name]: e.target.value });
  const handlePdfFile = (e) => setPdfFile(e.target.files[0]);
  const selectCategory = (cat) => {
    setManualForm({ ...manualForm, category: cat });
    setSearchTerm(cat);
    setIsDropdownOpen(false);
  };
  const startEditManual = (manual) => {
    setManualForm({ title: manual.title, category: manual.category });
    setEditingManualId(manual._id);
    setSearchTerm(manual.category);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };
  const cancelEditManual = () => {
    setManualForm({ title: "", category: "" });
    setPdfFile(null);
    setSearchTerm("");
    setEditingManualId(null);
    document.getElementById("pdfInput").value = "";
  };
  const submitManual = async (e) => {
    e.preventDefault();
    if (!manualForm.category) return alert("Select category");
    setOverlayText("Processing...");
    setIsProcessing(true);
    setProcessStatus("loading");
    const data = new FormData();
    data.append("title", manualForm.title);
    data.append("category", manualForm.category);
    if (pdfFile) data.append("pdfFile", pdfFile);
    try {
      if (editingManualId) {
        await axios.put(`${API_URL}/api/manuals/${editingManualId}`, data);
      } else {
        await axios.post(`${API_URL}/api/manuals`, data);
      }
      setOverlayText("Manual Saved!");
      setProcessStatus("success");
      cancelEditManual();
      fetchManuals();
      setTimeout(() => {
        setIsProcessing(false);
        setProcessStatus("idle");
      }, 1500);
    } catch (err) {
      setOverlayText("Error");
      setProcessStatus("error");
      setTimeout(() => {
        setIsProcessing(false);
        setProcessStatus("idle");
      }, 1500);
    }
  };
  const deleteManual = async (id, e) => {
    e.stopPropagation();
    if (window.confirm("Delete this manual?")) {
      try {
        await axios.delete(`${API_URL}/api/manuals/${id}`);
        fetchManuals();
      } catch (err) {
        alert("Error deleting");
      }
    }
  };
  const getFileUrl = (path) =>
    path && path.startsWith("http") ? path : `${API_URL}/${path}`;
  const handleCardClick = (filePath) => {
    setPdfToOpen(getFileUrl(filePath));
  };
  const confirmOpenPdf = () => {
    if (pdfToOpen) {
      window.open(pdfToOpen, "_blank");
      setPdfToOpen(null);
    }
  };
  const cancelOpenPdf = () => {
    setPdfToOpen(null);
  };
  const triggerMerge = (id, e) => {
    e.stopPropagation();
    setMergeTargetId(id);
    mergeInputRef.current.click();
  };
  const handleMergeFileSelect = async (e) => {
    const file = e.target.files[0];
    if (!file || !mergeTargetId) return;
    setOverlayText("Merging...");
    setIsProcessing(true);
    setProcessStatus("loading");
    const data = new FormData();
    data.append("pdfFile", file);
    try {
      await axios.post(`${API_URL}/api/manuals/${mergeTargetId}/merge`, data);
      setOverlayText("Merged!");
      setProcessStatus("success");
      fetchManuals();
      setTimeout(() => {
        setIsProcessing(false);
        setProcessStatus("idle");
      }, 1500);
    } catch (err) {
      setOverlayText("Merge Failed");
      setProcessStatus("error");
      setTimeout(() => {
        setIsProcessing(false);
        setProcessStatus("idle");
      }, 2000);
    }
    e.target.value = "";
    setMergeTargetId(null);
  };
  const filteredCategories = CAR_CATEGORIES.filter((c) =>
    c.toLowerCase().includes(searchTerm.toLowerCase()),
  );

  return (
    <div className="app-wrapper">
      {isProcessing && (
        <div className="overlay-backdrop">
          <div className="loader-box">
            {processStatus === "loading" && (
              <>
                <div className="spinner-circle"></div>
                <p>{overlayText}</p>
              </>
            )}
            {processStatus === "success" && (
              <>
                <div className="icon-animate success">
                  <FaCheck />
                </div>
                <p>{overlayText}</p>
              </>
            )}
            {processStatus === "error" && (
              <>
                <div className="icon-animate error">
                  <FaTimes />
                </div>
                <p>{overlayText}</p>
              </>
            )}
          </div>
        </div>
      )}
      {pdfToOpen && (
        <div className="overlay-backdrop" onClick={cancelOpenPdf}>
          <div className="confirm-box" onClick={(e) => e.stopPropagation()}>
            <div className="confirm-icon">
              <FaFilePdf />
            </div>
            <h3>Open PDF?</h3>
            <p>View or Edit this manual?</p>
            <div className="confirm-actions">
              <button className="modal-btn cancel" onClick={cancelOpenPdf}>
                Cancel
              </button>
              <button className="modal-btn open" onClick={confirmOpenPdf}>
                <FaExternalLinkAlt /> Open PDF
              </button>
            </div>
          </div>
        </div>
      )}

      {/* --- NAVBAR WITH PHOTO --- */}
      <nav className="navbar">
        <div className="nav-content">
          <div className="brand">
            {/* Photo Added Here */}
            <img src={profilePic} alt="Masood" className="profile-pic-header" />
            <div>
              <h1>Masood Log</h1>
              <span>Pro Auto Electrician Dashboard</span>
            </div>
          </div>
          <div className="nav-menu">
            <button
              className={`nav-btn ${activeTab === "dashboard" ? "active" : ""}`}
              onClick={() => setActiveTab("dashboard")}
            >
              <FaCarSide /> Cars
            </button>
            <button
              className={`nav-btn ${activeTab === "manuals" ? "active" : ""}`}
              onClick={() => setActiveTab("manuals")}
            >
              <FaBook /> Manuals
            </button>
          </div>
        </div>
      </nav>

      <div className="container">
        {activeTab === "dashboard" && (
          <div className="grid-layout">
            <section className="form-card">
              <div className="card-header">
                <h2>{editingJobId ? "Edit Job" : "Add New"}</h2>
                <p>Vehicle details</p>
              </div>
              <form onSubmit={submitJob}>
                <div className="input-group">
                  <div className="field">
                    <label>Car Model</label>
                    <input
                      type="text"
                      name="carModel"
                      value={jobForm.carModel}
                      onChange={handleJobChange}
                      required
                      className="input-std"
                    />
                  </div>
                  <div className="field">
                    <label>Plate Number</label>
                    <input
                      type="text"
                      name="numberPlate"
                      value={jobForm.numberPlate}
                      onChange={handleJobChange}
                      required
                      className="input-std"
                    />
                  </div>
                </div>
                <div className="input-group">
                  <div className="field">
                    <label>Chassis Number (Opt)</label>
                    <input
                      type="text"
                      name="chassisNumber"
                      value={jobForm.chassisNumber}
                      onChange={handleJobChange}
                      className="input-std"
                      placeholder="VIN..."
                    />
                  </div>
                  <div className="field">
                    <label>Owner Name</label>
                    <input
                      type="text"
                      name="ownerName"
                      value={jobForm.ownerName}
                      onChange={handleJobChange}
                      className="input-std"
                    />
                  </div>
                </div>
                <div className="input-group">
                  <div className="field">
                    <label>Total Bill (AED)</label>
                    <input
                      type="number"
                      name="totalCost"
                      value={jobForm.totalCost}
                      onChange={handleJobChange}
                      required
                      className="input-std"
                    />
                  </div>
                  <div className="field">
                    <label>Paid Amount (AED)</label>
                    <input
                      type="number"
                      name="paidAmount"
                      value={jobForm.paidAmount}
                      onChange={handleJobChange}
                      required
                      className="input-std"
                    />
                  </div>
                </div>
                <textarea
                  name="repairNotes"
                  value={jobForm.repairNotes}
                  onChange={handleJobChange}
                  required
                  rows="3"
                  className="input-std"
                  placeholder="Details..."
                ></textarea>
                <div className="photo-buttons">
                  <label className="btn btn-camera">
                    <FaCamera /> Main Photo
                    <input
                      type="file"
                      onChange={handleJobImage}
                      accept="image/*"
                      capture="environment"
                      hidden
                    />
                  </label>
                  <label className="btn btn-gallery">
                    <FaImages /> Gallery
                    <input
                      type="file"
                      onChange={handleJobImage}
                      accept="image/*"
                      hidden
                    />
                  </label>
                </div>
                {previewUrl && (
                  <div className="preview-area">
                    <img src={previewUrl} alt="Preview" />
                  </div>
                )}
                <div
                  style={{
                    marginTop: "25px",
                    borderTop: "1px solid #e2e8f0",
                    paddingTop: "15px",
                  }}
                >
                  <label
                    style={{
                      fontWeight: "700",
                      color: "#374151",
                      fontSize: "0.9rem",
                      display: "block",
                      marginBottom: "10px",
                    }}
                  >
                    <FaCogs /> Spare Parts Photos (Optional)
                  </label>
                  <div className="photo-buttons photo-buttons-compact">
                    <label
                      className="btn btn-camera btn-small"
                      style={{ background: "#059669" }}
                    >
                      <FaCamera /> Add Photo
                      <input
                        type="file"
                        onChange={handlePartsImages}
                        accept="image/*"
                        capture="environment"
                        hidden
                      />
                    </label>
                    <label
                      className="btn btn-gallery btn-small"
                      style={{ background: "#2563eb" }}
                    >
                      <FaImages /> Select Multiple
                      <input
                        type="file"
                        onChange={handlePartsImages}
                        accept="image/*"
                        multiple
                        hidden
                      />
                    </label>
                  </div>
                  {partsPreviews.length > 0 && (
                    <div className="parts-preview-grid">
                      {partsPreviews.map((src, i) => (
                        <div key={i} className="part-thumb">
                          <img src={src} alt="Part" />
                        </div>
                      ))}
                      <button
                        type="button"
                        onClick={clearParts}
                        style={{
                          background: "none",
                          border: "1px solid #ef4444",
                          color: "#ef4444",
                          borderRadius: "6px",
                          cursor: "pointer",
                          padding: "0 10px",
                          fontSize: "0.75rem",
                          height: "30px",
                          alignSelf: "center",
                        }}
                      >
                        Clear
                      </button>
                    </div>
                  )}
                </div>
                <div className="form-actions" style={{ marginTop: "25px" }}>
                  <button
                    type="submit"
                    className={`submit-btn ${editingJobId ? "btn-update" : ""}`}
                  >
                    {editingJobId ? (
                      <>
                        <FaSave /> Update
                      </>
                    ) : (
                      <>
                        <FaSave /> Save
                      </>
                    )}
                  </button>
                  {editingJobId && (
                    <button
                      type="button"
                      onClick={cancelEdit}
                      className="btn-cancel"
                    >
                      <FaTimes /> Cancel
                    </button>
                  )}
                </div>
              </form>
            </section>
            <section className="list-section">
              <div className="section-header">
                <h2>Recent Cars</h2>
                <span className="count-badge">{jobs.length}</span>
              </div>
              <div className="jobs-scroll">
                {jobs.map((job) => {
                  const bal = job.totalCost - job.paidAmount;
                  return (
                    <div key={job._id} className="job-card-large">
                      <div className="job-card-header">
                        <div className="job-id-date">
                          <span className="large-id-badge">
                            #{job.jobId || "N/A"}
                          </span>
                          <span className="job-date">
                            <FaCalendarAlt />{" "}
                            {new Date(job.date).toLocaleDateString()}
                          </span>
                        </div>
                        <span
                          className={`large-status-badge ${bal <= 0 ? "paid" : "due"}`}
                        >
                          {bal <= 0 ? "PAID" : `DUE: ${bal}`}
                        </span>
                      </div>
                      <div className="job-main-info">
                        <h3 className="large-model-text">{job.carModel}</h3>
                        <div className="plate-vin-wrapper">
                          <span className="plate-box">{job.numberPlate}</span>
                          {job.chassisNumber && (
                            <span className="vin-text">
                              <FaBarcode /> {job.chassisNumber}
                            </span>
                          )}
                        </div>
                      </div>
                      {job.imagePath && (
                        <div className="large-image-container">
                          <img src={getFileUrl(job.imagePath)} alt="Vehicle" />
                        </div>
                      )}
                      {job.partsImages && job.partsImages.length > 0 && (
                        <div className="card-parts-gallery">
                          <span className="parts-label">
                            <FaCogs /> Spare Parts:
                          </span>
                          <div className="parts-scroll">
                            {job.partsImages.map((path, idx) => (
                              <img
                                key={idx}
                                src={getFileUrl(path)}
                                alt="Part"
                                className="card-part-thumb"
                                onClick={() =>
                                  window.open(getFileUrl(path), "_blank")
                                }
                              />
                            ))}
                          </div>
                        </div>
                      )}
                      <div className="job-details-grid">
                        <div className="detail-box">
                          <span className="detail-label">Owner</span>
                          <span className="detail-value">
                            <FaUser /> {job.ownerName}
                          </span>
                        </div>
                        <div className="detail-box">
                          <span className="detail-label">Total</span>
                          <span className="detail-value">{job.totalCost}</span>
                        </div>
                        <div className="detail-box">
                          <span className="detail-label">Balance</span>
                          <span
                            className="detail-value"
                            style={{ color: bal > 0 ? "#ef4444" : "#10b981" }}
                          >
                            {bal <= 0 ? "0" : bal}
                          </span>
                        </div>
                      </div>
                      <div className="large-notes-box">
                        <span className="detail-label">Repair Notes:</span>
                        <p>{job.repairNotes}</p>
                      </div>
                      <div className="job-card-footer">
                        <button
                          className="footer-btn edit"
                          onClick={() => startEditJob(job)}
                        >
                          <FaEdit /> Edit
                        </button>
                        <button
                          className="footer-btn delete"
                          onClick={() => deleteJob(job._id)}
                        >
                          <FaTrashAlt /> Delete
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          </div>
        )}
        {activeTab === "manuals" && (
          /* Manuals section (Code same as before, condensed for brevity) */
          <div className="grid-layout">
            <section className="form-card" style={{ height: "fit-content" }}>
              <div className="card-header">
                <h2>{editingManualId ? "Edit Manual" : "Upload Manual"}</h2>
                <p>Save Wiring & PDF</p>
              </div>
              <form onSubmit={submitManual}>
                <div className="field">
                  <label>Title</label>
                  <input
                    type="text"
                    name="title"
                    value={manualForm.title}
                    onChange={handleManualChange}
                    required
                    className="input-std"
                  />
                </div>
                <div className="field" ref={dropdownRef}>
                  <label>Category</label>
                  <div className="search-dropdown-container">
                    <div className="search-input-wrapper">
                      <FaSearch className="search-icon" />
                      <input
                        type="text"
                        placeholder="Search..."
                        value={searchTerm}
                        onChange={(e) => {
                          setSearchTerm(e.target.value);
                          setIsDropdownOpen(true);
                        }}
                        onFocus={() => setIsDropdownOpen(true)}
                        className="input-std search-input"
                      />
                      <FaChevronDown
                        className="chevron-icon"
                        onClick={() => setIsDropdownOpen(!isDropdownOpen)}
                      />
                    </div>
                    {isDropdownOpen && (
                      <div className="dropdown-list">
                        {filteredCategories.length ? (
                          filteredCategories.map((c, i) => (
                            <div
                              key={i}
                              className="dropdown-item"
                              onClick={() => selectCategory(c)}
                            >
                              {c}
                            </div>
                          ))
                        ) : (
                          <div className="dropdown-item no-result">
                            No category
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
                <div className="field">
                  <label>PDF File {editingManualId && "(Optional)"}</label>
                  <label className="file-drop-area">
                    {pdfFile ? (
                      <div style={{ color: "#2563eb", textAlign: "center" }}>
                        <FaCheckCircle size={30} />
                        <p>✅ {pdfFile.name}</p>
                      </div>
                    ) : (
                      <div style={{ color: "#666", textAlign: "center" }}>
                        <FaFilePdf size={30} color="#e74c3c" />
                        <p>
                          {editingManualId
                            ? "Change PDF (Optional)"
                            : "Select PDF"}
                        </p>
                      </div>
                    )}
                    <input
                      id="pdfInput"
                      type="file"
                      onChange={handlePdfFile}
                      accept="application/pdf"
                      hidden
                      required={!editingManualId}
                    />
                  </label>
                </div>
                <div className="form-actions">
                  <button
                    type="submit"
                    className={`submit-btn ${editingManualId ? "btn-update" : ""}`}
                    style={!editingManualId ? { background: "#e74c3c" } : {}}
                  >
                    {editingManualId ? (
                      <>
                        <FaSave /> Update Manual
                      </>
                    ) : (
                      <>
                        <FaSave /> Upload PDF
                      </>
                    )}
                  </button>
                  {editingManualId && (
                    <button
                      type="button"
                      onClick={cancelEditManual}
                      className="btn-cancel"
                    >
                      <FaTimes /> Cancel
                    </button>
                  )}
                </div>
              </form>
              <input
                type="file"
                ref={mergeInputRef}
                onChange={handleMergeFileSelect}
                accept="application/pdf"
                style={{ display: "none" }}
              />
            </section>
            <section className="list-section">
              <div className="section-header">
                <h2>Saved Manuals</h2>
                <span className="count-badge">{manuals.length}</span>
              </div>
              <div className="jobs-scroll">
                {manuals.map((m) => (
                  <div
                    key={m._id}
                    className="job-card pdf-card clickable-card"
                    onClick={() => handleCardClick(m.filePath)}
                  >
                    <div className="pdf-info-group">
                      <div className="pdf-icon">
                        <FaFilePdf size={30} color="#e74c3c" />
                      </div>
                      <div className="pdf-info">
                        <h3>{m.title}</h3>
                        <span className="badge-category">{m.category}</span>
                      </div>
                    </div>
                    <div className="action-buttons">
                      <button
                        className="icon-btn edit-btn"
                        onClick={(e) => {
                          e.stopPropagation();
                          startEditManual(m);
                        }}
                      >
                        <FaEdit /> <span>Edit</span>
                      </button>
                      <button
                        className="icon-btn merge-btn"
                        onClick={(e) => triggerMerge(m._id, e)}
                      >
                        <FaObjectGroup /> <span>Merge</span>
                      </button>
                      <button
                        className="icon-btn delete-btn"
                        onClick={(e) => deleteManual(m._id, e)}
                      >
                        <FaTrashAlt /> <span>Delete</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>
        )}
      </div>
    </div>
  );
}

export default App;
