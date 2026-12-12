import React, { useEffect, useState, useRef } from "react";
import PatientLogin from "./PatientLogin.jsx";
import PatientDashboard from "./PatientDashboard.jsx";
import AppointmentsView from "./components/AppointmentsView.jsx";
import DoctorsView from "./components/DoctorsView.jsx";
import VoiceAssistantView from "./components/VoiceAssistantView.jsx";

const LANG_MAP = {
  en: { label: "English", speechCode: "en-US" },
  ta: { label: "தமிழ் (Tamil)", speechCode: "ta-IN" },
  tanglish: { label: "Tanglish", speechCode: "en-IN" },
};

const NAV_ITEMS = [
  { id: "dashboard", label: "Dashboard" },
  { id: "appointments", label: "Appointments" },
  { id: "doctors", label: "Doctors" },
  { id: "voice", label: "AI Voice Assistant" },
];

export default function App() {
  const [patient, setPatient] = useState(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [activeTab, setActiveTab] = useState("dashboard");
  const [appointments, setAppointments] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [history, setHistory] = useState([]);
  const [selectedApptId, setSelectedApptId] = useState("");
  const [language, setLanguage] = useState("en");
  const [transcript, setTranscript] = useState("");
  const [listening, setListening] = useState(false);
  const [voiceState, setVoiceState] = useState("Idle");
  const [pendingIntent, setPendingIntent] = useState(null);
  const [aiReply, setAiReply] = useState("");
  const [statusMsg, setStatusMsg] = useState("");
  const [newDate, setNewDate] = useState("2026-12-18");
  const [newTime, setNewTime] = useState("11:00");
  const [newType, setNewType] = useState("in-person");
  const [bookingLoading, setBookingLoading] = useState(false);
  const recognitionRef = useRef(null);

  async function loadData() {
    try {
      const [aRes, dRes] = await Promise.all([
        fetch("/api/appointments", { credentials: "include" }),
        fetch("/api/doctors", { credentials: "include" }),
      ]);
      const aData = await aRes.json();
      const dData = await dRes.json();
      setAppointments(aData.appointments || []);
      setHistory(aData.history || []);
      setDoctors(dData.doctors || []);
      if (aData.appointments?.length && !selectedApptId) {
        setSelectedApptId(aData.appointments[0].id);
      }
    } catch {
      setStatusMsg("Unable to reach backend API.");
    }
  }

  useEffect(() => {
    fetch("/api/auth/me", { credentials: "include" })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.patient) {
          setPatient(data.patient);
          loadData();
        }
      })
      .finally(() => setAuthChecked(true));
  }, []);

  function speak(text) {
    if (!("speechSynthesis" in window) || !text) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    const targetLang = LANG_MAP[language].speechCode;
    const voices = window.speechSynthesis.getVoices();
    const exactVoice = voices.find((v) => v.lang.toLowerCase().startsWith(targetLang.toLowerCase()));
    const baseVoice = voices.find((v) => v.lang.toLowerCase().startsWith(targetLang.split("-")[0].toLowerCase()));
    const fallbackVoice = voices.find((v) => v.lang.toLowerCase().startsWith("en")) || voices[0];
    if (exactVoice || baseVoice) {
      utter.voice = exactVoice || baseVoice;
      utter.lang = utter.voice.lang;
    } else if (fallbackVoice) {
      utter.voice = fallbackVoice;
      utter.lang = fallbackVoice.lang;
    } else {
      utter.lang = targetLang;
    }
    window.speechSynthesis.speak(utter);
  }

  function startListening() {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setVoiceState("Error");
      setStatusMsg("Browser speech recognition unavailable. Please type your request below.");
      return;
    }
    const rec = new SpeechRecognition();
    rec.lang = LANG_MAP[language].speechCode;
    rec.interimResults = false;
    rec.onstart = () => {
      setListening(true);
      setVoiceState("Listening");
    };
    rec.onend = () => setListening(false);
    rec.onresult = (e) => {
      const text = e.results[0][0].transcript;
      setTranscript(text);
      interpretText(text);
    };
    rec.onerror = (e) => {
      setListening(false);
      setVoiceState("Error");
      setStatusMsg(`Voice recognition error: ${e.error || "unavailable"}. You can type your request below.`);
    };
    recognitionRef.current = rec;
    rec.start();
  }

  async function interpretText(textToUse) {
    const text = (textToUse ?? transcript).trim();
    if (!text) return;
    setVoiceState("Processing");
    setStatusMsg("Processing your request...");
    const res = await fetch("/api/voice/interpret", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ text, language }),
    });
    const data = await res.json();
    setPendingIntent(data);
    setAiReply(data.reply || "");
    if (data.intent === "CANCEL" && (data.appointment_date || data.appointment_time)) {
      const matched = appointments.find(
        (a) =>
          a.status !== "cancelled" &&
          (!data.appointment_date || a.appointment_date === data.appointment_date) &&
          (!data.appointment_time || a.appointment_time === data.appointment_time)
      );
      if (matched) setSelectedApptId(matched.id);
    }
    if (data.appointment_date) setNewDate(data.appointment_date);
    if (data.appointment_time) setNewTime(data.appointment_time);
    if (data.appointment_type) setNewType(data.appointment_type);
    speak(data.reply);
    setVoiceState(data.intent === "UNKNOWN" ? "Idle" : "Waiting for Confirmation");
    setStatusMsg(`Intent detected: ${data.intent}`);
  }

  async function executeConfirmedAction() {
    if (!pendingIntent) return;
    if (!selectedApptId) {
      setStatusMsg("No appointment selected or available.");
      return;
    }
    const selectedAppt = appointments.find((a) => a.id === selectedApptId);
    if (selectedAppt?.status === "cancelled" && pendingIntent.intent !== "ESCALATE") {
      const msg = "This appointment is already cancelled and cannot be modified.";
      setStatusMsg(msg);
      speak(msg);
      return;
    }

    const intent = pendingIntent.intent;
    let endpoint = "";
    let body = { confirmed: true };
    if (intent === "CONFIRM") endpoint = `/api/appointments/${selectedApptId}/confirm`;
    else if (intent === "CANCEL") {
      endpoint = `/api/appointments/${selectedApptId}/cancel`;
      body.reason = pendingIntent.reason || transcript;
    } else if (intent === "RESCHEDULE") {
      endpoint = `/api/appointments/${selectedApptId}/reschedule`;
      body.appointment_date = newDate;
      body.appointment_time = newTime;
    } else if (intent === "ALTER") {
      endpoint = `/api/appointments/${selectedApptId}/alter`;
      body.appointment_type = newType;
      body.appointment_date = newDate;
      body.appointment_time = newTime;
    } else if (intent === "ESCALATE") {
      endpoint = `/api/appointments/${selectedApptId}/escalate`;
    } else {
      setStatusMsg("Please choose a valid appointment action.");
      return;
    }

    const res = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify(body),
    });
    const result = await res.json();
    if (!res.ok) {
      setVoiceState("Error");
      setStatusMsg(result.error || "Action failed");
      speak(result.error || "Action failed");
      return;
    }
    setVoiceState("Completed");
    setStatusMsg(result.message || "Done!");
    speak(result.message || "Done!");
    setPendingIntent(null);
    await loadData();
  }

  async function handleBook(payload) {
    setBookingLoading(true);
    try {
      const res = await fetch("/api/appointments/book", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setStatusMsg(data.error || "Could not book appointment.");
        return;
      }
      setStatusMsg(data.message);
      if (data.appointment?.id) setSelectedApptId(data.appointment.id);
      await loadData();
    } finally {
      setBookingLoading(false);
    }
  }

  async function handleDeleteCancelled(apptId) {
    const res = await fetch(`/api/appointments/${apptId}`, { method: "DELETE", credentials: "include" });
    const data = await res.json();
    if (!res.ok) {
      setStatusMsg(data.error || "Could not delete appointment.");
      return;
    }
    setStatusMsg(data.message);
    setAppointments((prev) => prev.filter((a) => a.id !== apptId));
    if (selectedApptId === apptId) setSelectedApptId("");
    await loadData();
  }

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST", credentials: "include" });
    setPatient(null);
    setAppointments([]);
    setHistory([]);
  }

  if (!authChecked) {
    return <div style={{ padding: "3rem", textAlign: "center", color: "var(--text-muted)" }}>Loading Patient Portal...</div>;
  }

  if (!patient) {
    return (
      <PatientLogin
        onLoginSuccess={(p) => {
          setPatient(p);
          loadData();
        }}
      />
    );
  }

  const currentNav = NAV_ITEMS.find((n) => n.id === activeTab);

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="sidebar-brand">
          <div style={{ width: 36, height: 36, borderRadius: 8, backgroundColor: "var(--teal)", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 800, fontSize: "1.2rem" }}>
            +
          </div>
          <div>
            <div style={{ fontWeight: 700, fontSize: "1rem" }}>CityCare</div>
            <div style={{ fontSize: "0.75rem", color: "#94A3B8" }}>Patient Portal</div>
          </div>
        </div>
        <nav className="sidebar-nav">
          {NAV_ITEMS.map((item) => (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`nav-item ${activeTab === item.id ? "active" : ""}`}
            >
              {item.label}
            </button>
          ))}
        </nav>
      </aside>

      <div className="main-area">
        <header className="topbar">
          <div style={{ fontWeight: 700, fontSize: "1.05rem", color: "var(--navy)" }}>
            {currentNav?.label || "Dashboard"}
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: "0.9rem" }}>
            <span style={{ fontSize: "0.86rem", color: "var(--text-muted)" }}>{patient.name}</span>
            <button className="btn btn-outline" style={{ padding: "0.4rem 0.8rem", fontSize: "0.82rem" }} onClick={handleLogout}>
              Logout
            </button>
          </div>
        </header>

        <main className="page-content">
          {activeTab === "dashboard" && (
            <PatientDashboard
              patient={patient}
              appointments={appointments}
              doctors={doctors}
              history={history}
              onNavigate={setActiveTab}
            />
          )}
          {activeTab === "appointments" && (
            <AppointmentsView
              appointments={appointments}
              doctors={doctors}
              onBook={handleBook}
              onDeleteCancelled={handleDeleteCancelled}
              bookingLoading={bookingLoading}
            />
          )}
          {activeTab === "doctors" && <DoctorsView doctors={doctors} />}
          {activeTab === "voice" && (
            <VoiceAssistantView
              language={language}
              setLanguage={setLanguage}
              langMap={LANG_MAP}
              listening={listening}
              voiceState={voiceState}
              startListening={startListening}
              transcript={transcript}
              setTranscript={setTranscript}
              interpretText={interpretText}
              statusMsg={statusMsg}
              aiReply={aiReply}
              pendingIntent={pendingIntent}
              setPendingIntent={setPendingIntent}
              appointments={appointments}
              selectedApptId={selectedApptId}
              setSelectedApptId={setSelectedApptId}
              newDate={newDate}
              setNewDate={setNewDate}
              newTime={newTime}
              setNewTime={setNewTime}
              newType={newType}
              setNewType={setNewType}
              executeConfirmedAction={executeConfirmedAction}
            />
          )}
        </main>
      </div>
    </div>
  );
}
