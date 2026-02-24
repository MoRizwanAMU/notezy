import React, { useState, useEffect } from "react";
import axios from "axios";
import {
  Search,
  Plus,
  ArrowLeft,
  Paperclip,
  Send,
  X,
  CheckCheck,
  StickyNote,
  Bot,
  MessageSquare,
  Camera,
  Image as ImageIcon,
  MoreVertical,
  User,
  FolderOpen,
  Edit2,
  Trash2,
  LogOut,
} from "lucide-react";
import "./App.css";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

const AI_MODELS = [
  { id: "chatgpt", name: "ChatGPT" },
  { id: "gemini", name: "Gemini" },
  { id: "deepseek", name: "DeepSeek" },
  { id: "copilot", name: "Copilot" },
];

function App() {
  const [activeTab, setActiveTab] = useState("home");

  // Modals
  const [showAddModal, setShowAddModal] = useState(false);
  const [showSectionModal, setShowSectionModal] = useState(false);
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [showRegisterModal, setShowRegisterModal] = useState(false);

  // Dropdowns (Menu) State
  const [showSectionMenu, setShowSectionMenu] = useState(false);
  const [activeContactMenu, setActiveContactMenu] = useState(null);

  // Data States
  const [newCarName, setNewCarName] = useState("");
  const [newSectionName, setNewSectionName] = useState("");
  const [noteContacts, setNoteContacts] = useState([]);
  const [activeContact, setActiveContact] = useState(null);

  // Sections (Folders)
  const [carSections, setCarSections] = useState({});
  const [activeSection, setActiveSection] = useState(null);

  // Edit States
  const [editSectionMode, setEditSectionMode] = useState(false);
  const [isEditingCar, setIsEditingCar] = useState(false);
  const [editingCarId, setEditingCarId] = useState(null);

  const [noteMessages, setNoteMessages] = useState([]);
  const [noteInput, setNoteInput] = useState("");
  const [noteSearch, setNoteSearch] = useState("");

  // Auth States
  const [user, setUser] = useState(null);
  const [authName, setAuthName] = useState("");
  const [authEmail, setAuthEmail] = useState("");
  const [authPassword, setAuthPassword] = useState("");

  // AI State
  const [selectedAi, setSelectedAi] = useState("chatgpt");
  const [aiInput, setAiInput] = useState("");
  const [aiMessages, setAiMessages] = useState([
    {
      role: "assistant",
      content:
        "Hello Masood! Main aapka AI mechanic hoon. Car mein kya fault aa raha hai?",
    },
  ]);
  const [isAiTyping, setIsAiTyping] = useState(false);

  useEffect(() => {
    if (activeTab === "notes") fetchNoteContacts();
  }, [activeTab]);

  const fetchNoteContacts = async () => {
    try {
      const res = await axios.get(`${API_URL}/api/notes/contacts`);
      setNoteContacts(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchMessages = async (sectionId) => {
    try {
      const res = await axios.get(`${API_URL}/api/notes/messages/${sectionId}`);
      setNoteMessages(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  // --- AUTHENTICATION ---
  const handleRegister = async (e) => {
    e.preventDefault();
    try {
      alert(`Registration successful for ${authName}!`);
      setShowRegisterModal(false);
      setAuthName("");
      setAuthEmail("");
      setAuthPassword("");
      setShowLoginModal(true);
    } catch (err) {
      alert("Registration Failed.");
    }
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    try {
      setUser({ name: "Masood", email: authEmail });
      setShowLoginModal(false);
      setAuthEmail("");
      setAuthPassword("");
    } catch (err) {
      alert("Login Failed.");
    }
  };

  const handleLogout = () => {
    setUser(null);
  };

  // --- CAR ACTIONS ---
  const handleAddOrEditCar = async (e) => {
    e.preventDefault();
    if (!newCarName.trim()) return;

    try {
      if (isEditingCar) {
        await axios.put(`${API_URL}/api/notes/contacts/${editingCarId}`, {
          name: newCarName,
        });
        if (activeContact && activeContact._id === editingCarId) {
          setActiveContact((prev) => ({ ...prev, name: newCarName }));
        }
      } else {
        await axios.post(`${API_URL}/api/notes/contacts`, { name: newCarName });
      }

      setNewCarName("");
      setShowAddModal(false);
      setIsEditingCar(false);
      setEditingCarId(null);
      fetchNoteContacts();
    } catch (err) {
      alert("Error saving car");
    }
  };

  const openEditCarModal = (contact) => {
    setNewCarName(contact.name);
    setIsEditingCar(true);
    setEditingCarId(contact._id);
    setActiveContactMenu(null);
    setShowAddModal(true);
  };

  const handleDeleteCar = async (id) => {
    if (
      window.confirm(
        "Are you sure you want to delete this car? All records will be removed.",
      )
    ) {
      try {
        await axios.delete(`${API_URL}/api/notes/contacts/${id}`);
        if (activeContact && activeContact._id === id) {
          setActiveContact(null);
          setActiveSection(null);
        }
        setActiveContactMenu(null);
        fetchNoteContacts();
      } catch (err) {
        console.error(err);
      }
    }
  };

  // --- SECTION ACTIONS ---
  const handleAddSection = (e) => {
    e.preventDefault();
    if (!newSectionName.trim() || !activeContact) return;

    if (editSectionMode) {
      setCarSections((prev) => {
        const updatedSections = prev[activeContact._id].map((sec) =>
          sec.id === activeSection.id ? { ...sec, name: newSectionName } : sec,
        );
        return { ...prev, [activeContact._id]: updatedSections };
      });
      setActiveSection((prev) => ({ ...prev, name: newSectionName }));
      setEditSectionMode(false);
    } else {
      const newSec = {
        id: Date.now().toString(),
        name: newSectionName,
        date: new Date().toLocaleDateString(),
      };
      setCarSections((prev) => ({
        ...prev,
        [activeContact._id]: [...(prev[activeContact._id] || []), newSec],
      }));
    }

    setNewSectionName("");
    setShowSectionModal(false);
  };

  const handleDeleteSection = () => {
    if (
      window.confirm(
        "Are you sure you want to delete this section? All messages inside will be lost.",
      )
    ) {
      setCarSections((prev) => {
        const updatedSections = prev[activeContact._id].filter(
          (sec) => sec.id !== activeSection.id,
        );
        return { ...prev, [activeContact._id]: updatedSections };
      });
      setActiveSection(null);
      setShowSectionMenu(false);
    }
  };

  const openEditSectionModal = () => {
    setNewSectionName(activeSection.name);
    setEditSectionMode(true);
    setShowSectionMenu(false);
    setShowSectionModal(true);
  };

  // --- MESSAGE ACTIONS ---
  const handleSendMessage = async () => {
    if (!activeSection || !noteInput.trim()) return;
    try {
      await axios.post(`${API_URL}/api/notes/messages/${activeSection.id}`, {
        type: "text",
        content: noteInput,
      });
      setNoteInput("");
      fetchMessages(activeSection.id);
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteMessage = async (msgId) => {
    if (window.confirm("Delete this message?")) {
      try {
        await axios.delete(`${API_URL}/api/notes/messages/${msgId}`);
        fetchMessages(activeSection.id);
      } catch (error) {
        console.error(error);
      }
    }
  };

  // --- AI ACTIONS (DETAILED RESPONSE LOGIC) ---
  const handleAiSend = () => {
    if (!aiInput.trim()) return;
    const newUserMsg = { role: "user", content: aiInput };
    setAiMessages((prev) => [...prev, newUserMsg]);
    setAiInput("");
    setIsAiTyping(true);

    setTimeout(() => {
      const detailedResponse = `Yahan aapke sawal "${newUserMsg.content}" ka detailed analysis hai:

🛠️ 1. Initial Diagnosis (Shuruaati Jaanch):
• Sabse pehle battery voltage check karein. Multimeter se verify karein ki engine off hone par 12.6V aur engine start hone par 13.7V se 14.7V aa raha hai ya nahi.
• Battery terminals aur ground cables (Earth wire) ko clean aur tight karein.

🔌 2. Wiring & Fuse Box Check:
• Under-hood aur Cabin dono fuse boxes mein related fuses ko multimeter ki continuity par set karke check karein.
• Kisi bhi jale hue wire, melted connector, ya loose pin ko physically inspect karein.

💻 3. OBD2 Scanning & Data Logging:
• OBD2 Scanner connect karein aur Live Data check karein. 
• Agar koi communication error (U-codes) ya sensor error (P-codes) hai, toh uski freeze-frame details note kar lein.

⚙️ 4. Recommended Solution (Kaise theek karein):
• Agar specific sensor ka error hai, toh uske 3-wire socket (5V Reference, Ground, Signal) ko back-probe karke voltage check karein.
• Relays ko nikal kar check karein ki click sound aa rahi hai ya nahi.

Agar fault abhi bhi theek na ho, toh mujhe exact OBD Code aur car ka Model/Year batayein, taaki main aapko exact wiring diagram guide kar saku.`;

      setAiMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: detailedResponse,
        },
      ]);
      setIsAiTyping(false);
    }, 2000);
  };

  const closeAllMenus = () => {
    setShowSectionMenu(false);
    setActiveContactMenu(null);
  };

  return (
    <div className="app-main-container" onClick={closeAllMenus}>
      {/* 1. HOME SCREEN */}
      {activeTab === "home" && (
        <div className="game-home-view">
          <div className="home-top-nav">
            {user ? (
              <div className="user-profile-nav">
                <span className="welcome-text">Hi, {user.name}</span>
                <button className="auth-btn login-btn" onClick={handleLogout}>
                  <LogOut size={16} /> Logout
                </button>
              </div>
            ) : (
              <>
                <button
                  className="auth-btn login-btn"
                  onClick={() => setShowLoginModal(true)}
                >
                  <User size={16} /> Login
                </button>
                <button
                  className="auth-btn register-btn"
                  onClick={() => setShowRegisterModal(true)}
                >
                  Register
                </button>
              </>
            )}
          </div>

          <div className="game-buttons-layout">
            <div
              className="neon-circle-btn blue"
              onClick={() => setActiveTab("notes")}
            >
              <div className="circle-bg">
                <StickyNote size={50} color="#141539" />
                <span>CAR NOTES</span>
              </div>
            </div>
            <div
              className="neon-circle-btn green"
              onClick={() => setActiveTab("ai")}
            >
              <div className="circle-bg">
                <Bot size={50} color="#141539" />
                <span>AI MECHANIC</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 2. CAR NOTES */}
      {activeTab === "notes" && (
        <div className="whatsapp-full-screen">
          {/* LEFT SIDEBAR (CAR LIST) */}
          <div className={`wa-sidebar ${activeContact ? "hide-mobile" : ""}`}>
            <header className="wa-sidebar-header">
              <div className="wa-user-bar">
                <button
                  className="action-back-btn"
                  onClick={() => setActiveTab("home")}
                >
                  <ArrowLeft size={16} /> Back
                </button>
                <div className="wa-header-icons">
                  <Plus
                    className="wa-icon"
                    onClick={(e) => {
                      e.stopPropagation();
                      setIsEditingCar(false);
                      setNewCarName("");
                      setShowAddModal(true);
                    }}
                    title="Add Car"
                  />
                  <MoreVertical className="wa-icon" />
                </div>
              </div>
              <div className="wa-search-bar">
                <div className="wa-search-input-box">
                  <Search size={18} />
                  <input
                    type="text"
                    placeholder="Search customer..."
                    value={noteSearch}
                    onChange={(e) => setNoteSearch(e.target.value)}
                  />
                </div>
              </div>
            </header>
            <div className="wa-chat-list">
              {noteContacts
                .filter((c) =>
                  c.name.toLowerCase().includes(noteSearch.toLowerCase()),
                )
                .map((contact) => (
                  <div
                    key={contact._id}
                    // Yahan menu-open class add ki hai overlapping rokne ke liye
                    className={`wa-contact-tile ${activeContact?._id === contact._id ? "active" : ""} ${activeContactMenu === contact._id ? "menu-open" : ""}`}
                    onClick={() => {
                      setActiveContact(contact);
                      setActiveSection(null);
                    }}
                  >
                    <div className="wa-tile-avatar">
                      {contact.name.charAt(0).toUpperCase()}
                    </div>
                    <div className="wa-tile-content">
                      <div className="wa-tile-top">
                        <span>{contact.name}</span>
                      </div>
                      <p className="wa-tile-preview">Tap to view sections</p>
                    </div>

                    <div className="contact-actions-wrapper">
                      <button
                        className={`contact-menu-btn ${activeContactMenu === contact._id ? "active" : ""}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          setActiveContactMenu(
                            activeContactMenu === contact._id
                              ? null
                              : contact._id,
                          );
                        }}
                      >
                        <MoreVertical size={20} />
                      </button>

                      {activeContactMenu === contact._id && (
                        <div
                          className="dropdown-menu contact-dropdown"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <div
                            className="menu-item"
                            onClick={(e) => {
                              e.stopPropagation();
                              openEditCarModal(contact);
                            }}
                          >
                            <Edit2 size={16} /> Edit Car
                          </div>
                          <div
                            className="menu-item delete"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDeleteCar(contact._id);
                            }}
                          >
                            <Trash2 size={16} /> Delete Car
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
            </div>
          </div>

          {/* RIGHT SIDE AREA */}
          <div
            className={`wa-chat-window ${!activeContact ? "hide-mobile" : ""}`}
          >
            {!activeContact ? (
              <div className="wa-empty-chat">
                <MessageSquare
                  size={60}
                  color="#00a884"
                  style={{ marginBottom: "15px" }}
                />
                <h2>WhatsApp Clone</h2>
                <p>
                  Select a customer car from the left to view or add sections.
                </p>
              </div>
            ) : !activeSection ? (
              // SECTION LIST VIEW
              <div className="sections-view-container">
                <header className="wa-chat-header">
                  <ArrowLeft
                    className="wa-icon wa-mobile-back"
                    onClick={() => setActiveContact(null)}
                  />
                  <div className="wa-chat-avatar">
                    {activeContact.name.charAt(0).toUpperCase()}
                  </div>
                  <div className="wa-chat-user-info">
                    <h3>{activeContact.name}</h3>
                    <span>Select a section or create a new one</span>
                  </div>
                  <button
                    className="action-back-btn"
                    onClick={(e) => {
                      e.stopPropagation();
                      setNewSectionName("");
                      setEditSectionMode(false);
                      setShowSectionModal(true);
                    }}
                    style={{
                      background: "#00a884",
                      color: "white",
                      border: "none",
                    }}
                  >
                    <Plus size={16} /> Add Section
                  </button>
                </header>

                <div className="sections-grid-area">
                  {carSections[activeContact._id] &&
                  carSections[activeContact._id].length > 0 ? (
                    <div className="sections-grid">
                      {carSections[activeContact._id].map((section) => (
                        <div
                          key={section.id}
                          className="folder-card"
                          onClick={() => {
                            setActiveSection(section);
                            fetchMessages(section.id);
                          }}
                        >
                          <FolderOpen size={40} color="#00a884" />
                          <h4>{section.name}</h4>
                          <span>{section.date}</span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="empty-sections-message">
                      <FolderOpen size={50} color="#d1d7db" />
                      <h3>No sections yet</h3>
                      <p>Click "Add Section" to create a new chat record.</p>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              // ACTUAL CHAT WINDOW
              <div className="chat-view-container">
                <header className="wa-chat-header">
                  <ArrowLeft
                    className="wa-icon"
                    onClick={() => setActiveSection(null)}
                  />
                  <div
                    className="wa-chat-avatar"
                    style={{ borderRadius: "8px" }}
                  >
                    <FolderOpen size={20} />
                  </div>
                  <div className="wa-chat-user-info">
                    <h3>{activeSection.name}</h3>
                    <span>{activeContact.name}</span>
                  </div>
                  <Search className="wa-icon" />

                  <div className="menu-container">
                    <MoreVertical
                      className="wa-icon"
                      onClick={(e) => {
                        e.stopPropagation();
                        setShowSectionMenu(!showSectionMenu);
                      }}
                    />
                    {showSectionMenu && (
                      <div
                        className="dropdown-menu section-dropdown"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div
                          className="menu-item"
                          onClick={openEditSectionModal}
                        >
                          <Edit2 size={16} /> Edit Section
                        </div>
                        <div
                          className="menu-item delete"
                          onClick={handleDeleteSection}
                        >
                          <Trash2 size={16} /> Delete Section
                        </div>
                      </div>
                    )}
                  </div>
                </header>

                <div className="wa-chat-bg-area">
                  {noteMessages.map((msg) => (
                    <div key={msg._id} className="wa-msg-bubble sent group">
                      <p style={{ whiteSpace: "pre-wrap", lineHeight: "1.4" }}>
                        {msg.content}
                      </p>
                      <div className="wa-msg-time">
                        {new Date(msg.timestamp).toLocaleTimeString([], {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                        <CheckCheck size={14} className="wa-check" />
                      </div>
                      <div
                        className="msg-actions"
                        onClick={() => handleDeleteMessage(msg._id)}
                      >
                        <Trash2 size={14} />
                      </div>
                    </div>
                  ))}
                </div>
                <footer className="wa-chat-footer">
                  <Paperclip className="wa-icon" />
                  <Camera className="wa-icon" />
                  <div className="wa-chat-input-wrapper">
                    <input
                      type="text"
                      placeholder="Type a note in this section..."
                      value={noteInput}
                      onChange={(e) => setNoteInput(e.target.value)}
                      onKeyDown={(e) =>
                        e.key === "Enter" && handleSendMessage()
                      }
                    />
                  </div>
                  <button className="wa-send-btn" onClick={handleSendMessage}>
                    <Send size={20} />
                  </button>
                </footer>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 3. IN-APP AI MECHANIC */}
      {activeTab === "ai" && (
        <div className="ai-full-screen">
          <header className="wa-chat-header ai-header">
            <button
              className="action-back-btn"
              onClick={() => setActiveTab("home")}
              style={{ marginRight: "15px" }}
            >
              <ArrowLeft size={16} /> Back
            </button>
            <div
              className="wa-chat-avatar"
              style={{ background: "#00a884", color: "white" }}
            >
              <Bot size={24} />
            </div>
            <div className="wa-chat-user-info" style={{ flex: 1 }}>
              <h3>AI Mechanic</h3>
              <span style={{ color: "#00a884" }}>Online</span>
            </div>

            <select
              className="ai-model-selector"
              value={selectedAi}
              onChange={(e) => setSelectedAi(e.target.value)}
            >
              {AI_MODELS.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>
            <MoreVertical className="wa-icon" />
          </header>

          <div className="wa-chat-bg-area ai-chat-bg">
            {aiMessages.map((m, i) => (
              <div
                key={i}
                className={`wa-msg-bubble ${m.role === "assistant" ? "received" : "sent"}`}
              >
                {m.role === "assistant" && (
                  <span className="ai-name-tag">
                    {AI_MODELS.find((x) => x.id === selectedAi)?.name}
                  </span>
                )}
                <p style={{ whiteSpace: "pre-wrap", lineHeight: "1.5" }}>
                  {m.content}
                </p>
                <div className="wa-msg-time">
                  {new Date().toLocaleTimeString([], {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </div>
              </div>
            ))}
            {isAiTyping && (
              <div className="wa-msg-bubble received typing-indicator">
                <span>AI is typing...</span>
              </div>
            )}
          </div>

          <footer className="wa-chat-footer ai-chat-footer">
            <Paperclip className="wa-icon" />
            <Camera
              className="wa-icon"
              onClick={() => alert("Upload photo feature coming soon!")}
            />
            <ImageIcon
              className="wa-icon"
              onClick={() => alert("Gallery feature coming soon!")}
            />
            <div className="wa-chat-input-wrapper">
              <input
                type="text"
                placeholder="Describe fault or wiring issue..."
                value={aiInput}
                onChange={(e) => setAiInput(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleAiSend()}
              />
            </div>
            <button className="wa-send-btn" onClick={handleAiSend}>
              <Send size={20} />
            </button>
          </footer>
        </div>
      )}

      {/* MODALS */}
      {showAddModal && (
        <div className="wa-modal-overlay">
          <div className="wa-modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="wa-modal-header">
              <h3>{isEditingCar ? "Edit Car" : "Add New Car"}</h3>
              <X
                onClick={() => setShowAddModal(false)}
                style={{ cursor: "pointer" }}
              />
            </div>
            <form onSubmit={handleAddOrEditCar} className="wa-modal-body">
              <input
                type="text"
                placeholder="Car Model & Plate No."
                autoFocus
                value={newCarName}
                onChange={(e) => setNewCarName(e.target.value)}
              />
              <div className="wa-modal-footer">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="wa-btn-cancel"
                >
                  CANCEL
                </button>
                <button type="submit" className="wa-btn-ok">
                  {isEditingCar ? "SAVE" : "OK"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showSectionModal && (
        <div className="wa-modal-overlay">
          <div className="wa-modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="wa-modal-header">
              <h3>{editSectionMode ? "Edit Section" : "Add New Section"}</h3>
              <X
                onClick={() => {
                  setShowSectionModal(false);
                  setEditSectionMode(false);
                }}
                style={{ cursor: "pointer" }}
              />
            </div>
            <form onSubmit={handleAddSection} className="wa-modal-body">
              <input
                type="text"
                placeholder="Section Name (e.g. AC Repair)"
                autoFocus
                value={newSectionName}
                onChange={(e) => setNewSectionName(e.target.value)}
              />
              <div className="wa-modal-footer">
                <button
                  type="button"
                  onClick={() => {
                    setShowSectionModal(false);
                    setEditSectionMode(false);
                  }}
                  className="wa-btn-cancel"
                >
                  CANCEL
                </button>
                <button type="submit" className="wa-btn-ok">
                  {editSectionMode ? "SAVE" : "CREATE"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* LOGIN / REGISTER MODALS */}
      {showLoginModal && (
        <div className="wa-modal-overlay">
          <div className="wa-modal-card">
            <div className="wa-modal-header" style={{ background: "#141539" }}>
              <h3>Login</h3>
              <X
                onClick={() => setShowLoginModal(false)}
                style={{ cursor: "pointer" }}
              />
            </div>
            <form onSubmit={handleLogin} className="wa-modal-body auth-form">
              <input
                type="email"
                placeholder="Email Address"
                required
                value={authEmail}
                onChange={(e) => setAuthEmail(e.target.value)}
              />
              <input
                type="password"
                placeholder="Password"
                required
                value={authPassword}
                onChange={(e) => setAuthPassword(e.target.value)}
              />
              <div className="wa-modal-footer">
                <button
                  type="button"
                  onClick={() => setShowLoginModal(false)}
                  className="wa-btn-cancel"
                >
                  CANCEL
                </button>
                <button
                  type="submit"
                  className="wa-btn-ok"
                  style={{ color: "#00d2ff" }}
                >
                  LOGIN
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showRegisterModal && (
        <div className="wa-modal-overlay">
          <div className="wa-modal-card">
            <div
              className="wa-modal-header"
              style={{ background: "#00d2ff", color: "#141539" }}
            >
              <h3>Register</h3>
              <X
                onClick={() => setShowRegisterModal(false)}
                style={{ cursor: "pointer" }}
              />
            </div>
            <form onSubmit={handleRegister} className="wa-modal-body auth-form">
              <input
                type="text"
                placeholder="Full Name"
                required
                value={authName}
                onChange={(e) => setAuthName(e.target.value)}
              />
              <input
                type="email"
                placeholder="Email Address"
                required
                value={authEmail}
                onChange={(e) => setAuthEmail(e.target.value)}
              />
              <input
                type="password"
                placeholder="Password"
                required
                value={authPassword}
                onChange={(e) => setAuthPassword(e.target.value)}
              />
              <div className="wa-modal-footer">
                <button
                  type="button"
                  onClick={() => setShowRegisterModal(false)}
                  className="wa-btn-cancel"
                >
                  CANCEL
                </button>
                <button
                  type="submit"
                  className="wa-btn-ok"
                  style={{ color: "#00d2ff" }}
                >
                  REGISTER
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
