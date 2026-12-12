import React, { useEffect, useState, useRef } from "react";
import PatientLogin from "./PatientLogin.jsx";
import PatientDashboard from "./PatientDashboard.jsx";

const LANG_MAP = {
  en: { label: "English", speechCode: "en-US" },
  ta: { label: "தமிழ் (Tamil)", speechCode: "ta-IN" },
  tanglish: { label: "Tanglish", speechCode: "en-IN" },
};

const STATUS_COLORS = {
  scheduled: { bg: "rgba(56, 189, 248, 0.15)", border: "rgba(56, 189, 248, 0.4)", text: "#7dd3fc" },
  confirmed: { bg: "rgba(16, 185, 129, 0.18)", border: "rgba(16, 185, 129, 0.45)", text: "#6ee7b7" },
  cancelled: { bg: "rgba(244, 63, 94, 0.18)", border: "rgba(244, 63, 94, 0.45)", text: "#fda4af" },
  rescheduled: { bg: "rgba(245, 158, 11, 0.18)", border: "rgba(245, 158, 11, 0.45)", text: "#fcd34d" },
};

export default function App() {
  const [patient, setPatient] = useState(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [showVoice, setShowVoice] = useState(true);
  const [history, setHistory] = useState([]);
  const [language, setLanguage] = useState("en");
  const [appointments, setAppointments] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [selectedApptId, setSelectedApptId] = useState("");
  const [transcript, setTranscript] = useState("");
  const [listening, setListening] = useState(false);
  const [pendingIntent, setPendingIntent] = useState(null);
  const [aiReply, setAiReply] = useState("");
  const [statusMsg, setStatusMsg] = useState("");
  const [newDate, setNewDate] = useState("2026-12-18");
  const [newTime, setNewTime] = useState("11:00");
  const [newType, setNewType] = useState("in-person");
  const [bookDoctorId, setBookDoctorId] = useState("");
  const [bookDate, setBookDate] = useState("2026-12-20");
  const [bookTime, setBookTime] = useState("10:00");
  const [bookType, setBookType] = useState("in-person");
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
      if (dData.doctors?.length && !bookDoctorId) {
        setBookDoctorId(dData.doctors[0].id);
      }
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

  async function handleBookAppointment(e) {
    e.preventDefault();
    if (!bookDoctorId) return;
    setBookingLoading(true);
    try {
      const res = await fetch("/api/appointments/book", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          doctor_id: bookDoctorId,
          appointment_date: bookDate,
          appointment_time: bookTime,
          appointment_type: bookType,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setStatusMsg(data.error || "Could not book appointment.");
        speak(data.error || "Could not book appointment.");
        return;
      }
      setStatusMsg(data.message);
      speak(data.message);
      if (data.appointment?.id) setSelectedApptId(data.appointment.id);
      await loadData();
    } finally {
      setBookingLoading(false);
    }
  }

  async function handleDeleteCancelled(e, apptId) {
    e.stopPropagation();
    const res = await fetch(`/api/appointments/${apptId}`, {
      method: "DELETE",
      credentials: "include",
    });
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
    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setStatusMsg("Browser speech recognition unavailable. Please type your request below.");
      return;
    }
    const rec = new SpeechRecognition();
    rec.lang = LANG_MAP[language].speechCode;
    rec.interimResults = false;
    rec.onstart = () => setListening(true);
    rec.onend = () => setListening(false);
    rec.onresult = (e) => {
      const text = e.results[0][0].transcript;
      setTranscript(text);
      interpretText(text);
    };
    rec.onerror = (e) => {
      setListening(false);
      setStatusMsg(`Voice recognition error: ${e.error || "unavailable"}. You can type your request below.`);
    };
    recognitionRef.current = rec;
    rec.start();
  }

  async function interpretText(textToUse) {
    const text = (textToUse ?? transcript).trim();
    if (!text) return;
    setStatusMsg("Processing your request...");
    const res = await fetch("/api/voice/interpret", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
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
      body: JSON.stringify(body),
    });
    const result = await res.json();
    if (!res.ok) {
      setStatusMsg(result.error || "Action failed");
      speak(result.error || "Action failed");
      return;
    }
    setStatusMsg(result.message || "Done!");
    speak(result.message || "Done!");
    setPendingIntent(null);
    await loadData();
  }

  if (!authChecked) {
    return <div style={{ padding: "3rem", textAlign: "center", color: "#94a3b8" }}>Loading Patient Portal...</div>;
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

  return (
    <div style={{ maxWidth: 880, margin: "0 auto", padding: "2.5rem 1.25rem" }}>
      <PatientDashboard
        patient={patient}
        appointments={appointments}
        history={history}
        onLogout={handleLogout}
        showVoice={showVoice}
        onOpenVoice={() => setShowVoice((v) => !v)}
      />
      {showVoice && (
      <>
      {/* Header */}
      <header style={{ marginBottom: "2rem", textAlign: "center" }}>
        <h1
          style={{
            margin: "0 0 0.5rem",
            fontSize: "2.25rem",
            fontWeight: 800,
            background: "linear-gradient(90deg, #f8fafc 0%, #7dd3fc 50%, #6ee7b7 100%)",
            WebkitBackgroundClip: "text",
            WebkitTextFillColor: "transparent",
          }}
        >
          Hospital AI Voice Receptionist
        </h1>
        <p style={{ margin: 0, color: "#94a3b8", fontSize: "0.95rem" }}>
          Speak naturally to confirm, cancel, reschedule, or alter your appointment.
        </p>
      </header>

      {/* Main Glassmorphic Voice Console */}
      <section
        style={{
          background: "linear-gradient(145deg, rgba(30, 41, 59, 0.72), rgba(15, 23, 42, 0.85))",
          backdropFilter: "blur(16px)",
          border: "1px solid rgba(148, 163, 184, 0.18)",
          borderRadius: 16,
          padding: "1.5rem",
          boxShadow: "0 20px 40px rgba(0, 0, 0, 0.35)",
          marginBottom: "1.75rem",
        }}
      >
        <div style={{ display: "flex", gap: "1rem", marginBottom: "1.1rem", alignItems: "center", flexWrap: "wrap" }}>
          <label style={{ color: "#cbd5e1", fontSize: "0.9rem", fontWeight: 500 }}>
            Language:{" "}
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              style={{
                marginLeft: "0.4rem",
                padding: "0.45rem 0.75rem",
                borderRadius: 8,
                background: "#0f172a",
                color: "#f8fafc",
                border: "1px solid rgba(148, 163, 184, 0.3)",
              }}
            >
              {Object.entries(LANG_MAP).map(([k, v]) => (
                <option key={k} value={k}>{v.label}</option>
              ))}
            </select>
          </label>

          <button
            onClick={startListening}
            disabled={listening}
            className={listening ? "mic-listening" : ""}
            style={{
              padding: "0.6rem 1.25rem",
              borderRadius: 10,
              border: "none",
              cursor: "pointer",
              fontWeight: 600,
              color: "#fff",
              background: listening
                ? "linear-gradient(135deg, #10b981, #059669)"
                : "linear-gradient(135deg, #0ea5e9, #6366f1)",
              boxShadow: "0 6px 18px rgba(14, 165, 233, 0.3)",
            }}
          >
            {listening ? "🎙️ Listening..." : "🎤 Speak to Receptionist"}
          </button>
        </div>

        <div style={{ display: "flex", gap: "0.6rem", marginBottom: "1rem" }}>
          <input
            type="text"
            value={transcript}
            onChange={(e) => setTranscript(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && interpretText()}
            placeholder="Or type your request (e.g. 'Confirm my appointment', 'date mathu 2026-12-20 14:00')"
            style={{
              flex: 1,
              padding: "0.7rem 0.9rem",
              borderRadius: 10,
              background: "rgba(15, 23, 42, 0.85)",
              color: "#f8fafc",
              border: "1px solid rgba(148, 163, 184, 0.25)",
              outline: "none",
            }}
          />
          <button
            onClick={() => interpretText()}
            style={{
              padding: "0.7rem 1.25rem",
              borderRadius: 10,
              border: "none",
              cursor: "pointer",
              fontWeight: 600,
              color: "#fff",
              background: "linear-gradient(135deg, #10b981, #0ea5e9)",
            }}
          >
            Send
          </button>
        </div>

        {statusMsg && (
          <div
            style={{
              padding: "0.65rem 0.9rem",
              background: "rgba(56, 189, 248, 0.12)",
              border: "1px solid rgba(56, 189, 248, 0.3)",
              color: "#bae6fd",
              borderRadius: 10,
              fontSize: "0.88rem",
              marginBottom: aiReply ? "0.75rem" : 0,
            }}
          >
            {statusMsg}
          </div>
        )}

        {aiReply && (
          <div
            style={{
              padding: "0.85rem 1rem",
              background: "linear-gradient(135deg, rgba(16, 185, 129, 0.16), rgba(6, 182, 212, 0.12))",
              border: "1px solid rgba(16, 185, 129, 0.35)",
              color: "#d1fae5",
              borderRadius: 10,
            }}
          >
            <strong>AI Receptionist:</strong> {aiReply}
          </div>
        )}
      </section>

      {/* Explicit Confirmation Card */}
      {pendingIntent && pendingIntent.intent !== "UNKNOWN" && (
        <section
          style={{
            background: "linear-gradient(145deg, rgba(30, 41, 59, 0.85), rgba(15, 23, 42, 0.95))",
            border: "1px solid rgba(99, 102, 241, 0.45)",
            padding: "1.25rem",
            borderRadius: 14,
            marginBottom: "1.75rem",
            boxShadow: "0 12px 28px rgba(99, 102, 241, 0.18)",
          }}
        >
          <h3 style={{ marginTop: 0, color: "#c7d2fe" }}>Confirm Action: {pendingIntent.intent}</h3>
          <div style={{ marginBottom: "1rem" }}>
            <label style={{ color: "#cbd5e1", fontSize: "0.9rem" }}>
              Target Appointment:{" "}
              <select
                value={selectedApptId}
                onChange={(e) => setSelectedApptId(e.target.value)}
                style={{ padding: "0.45rem 0.7rem", borderRadius: 6, background: "#0f172a", color: "#fff", border: "1px solid #334155", marginLeft: "0.4rem" }}
              >
                {appointments
                  .filter((a) => a.status !== "cancelled")
                  .map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.doctor_name || a.doctors?.name} — {a.appointment_date} at {a.appointment_time} ({a.status})
                    </option>
                  ))}
              </select>
            </label>
          </div>
          {(pendingIntent.intent === "RESCHEDULE" || pendingIntent.intent === "ALTER") && (
            <div style={{ display: "flex", gap: "0.9rem", marginBottom: "1rem", flexWrap: "wrap" }}>
              <label style={{ color: "#cbd5e1", fontSize: "0.9rem" }}>
                Date:{" "}
                <input
                  type="date"
                  value={newDate}
                  onChange={(e) => setNewDate(e.target.value)}
                  style={{ padding: "0.4rem", borderRadius: 6, background: "#0f172a", color: "#fff", border: "1px solid #334155" }}
                />
              </label>
              <label style={{ color: "#cbd5e1", fontSize: "0.9rem" }}>
                Time:{" "}
                <input
                  type="time"
                  value={newTime}
                  onChange={(e) => setNewTime(e.target.value)}
                  style={{ padding: "0.4rem", borderRadius: 6, background: "#0f172a", color: "#fff", border: "1px solid #334155" }}
                />
              </label>
              {pendingIntent.intent === "ALTER" && (
                <label style={{ color: "#cbd5e1", fontSize: "0.9rem" }}>
                  Type:{" "}
                  <select
                    value={newType}
                    onChange={(e) => setNewType(e.target.value)}
                    style={{ padding: "0.4rem", borderRadius: 6, background: "#0f172a", color: "#fff", border: "1px solid #334155" }}
                  >
                    <option value="in-person">In-Person</option>
                    <option value="telehealth">Telehealth</option>
                    <option value="follow-up">Follow-Up</option>
                  </select>
                </label>
              )}
            </div>
          )}
          <div style={{ display: "flex", gap: "0.75rem" }}>
            <button
              onClick={executeConfirmedAction}
              style={{
                padding: "0.6rem 1.2rem",
                background: "linear-gradient(135deg, #10b981, #059669)",
                color: "#fff",
                border: "none",
                borderRadius: 8,
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              Confirm & Update
            </button>
            <button
              onClick={() => setPendingIntent(null)}
              style={{
                padding: "0.6rem 1.2rem",
                background: "rgba(148, 163, 184, 0.15)",
                color: "#e2e8f0",
                border: "1px solid rgba(148, 163, 184, 0.3)",
                borderRadius: 8,
                cursor: "pointer",
              }}
            >
              Cancel
            </button>
          </div>
        </section>
      )}

      {/* Book New Appointment */}
      <section
        style={{
          background: "linear-gradient(145deg, rgba(30, 41, 59, 0.72), rgba(15, 23, 42, 0.85))",
          border: "1px solid rgba(56, 189, 248, 0.25)",
          borderRadius: 16,
          padding: "1.25rem 1.5rem",
          marginBottom: "1.75rem",
        }}
      >
        <h2 style={{ margin: "0 0 0.9rem", fontSize: "1.15rem", color: "#7dd3fc" }}>Book New Appointment</h2>
        <form onSubmit={handleBookAppointment} style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap", alignItems: "flex-end" }}>
          <label style={{ color: "#cbd5e1", fontSize: "0.85rem", flex: "1 1 200px" }}>
            Doctor
            <select
              value={bookDoctorId}
              onChange={(e) => setBookDoctorId(e.target.value)}
              style={{ display: "block", width: "100%", marginTop: "0.3rem", padding: "0.5rem", borderRadius: 8, background: "#0f172a", color: "#fff", border: "1px solid #334155" }}
            >
              {doctors.map((d) => (
                <option key={d.id} value={d.id}>{d.name} ({d.department})</option>
              ))}
            </select>
          </label>
          <label style={{ color: "#cbd5e1", fontSize: "0.85rem" }}>
            Date
            <input
              type="date"
              value={bookDate}
              onChange={(e) => setBookDate(e.target.value)}
              required
              style={{ display: "block", marginTop: "0.3rem", padding: "0.45rem", borderRadius: 8, background: "#0f172a", color: "#fff", border: "1px solid #334155" }}
            />
          </label>
          <label style={{ color: "#cbd5e1", fontSize: "0.85rem" }}>
            Time
            <input
              type="time"
              value={bookTime}
              onChange={(e) => setBookTime(e.target.value)}
              required
              style={{ display: "block", marginTop: "0.3rem", padding: "0.45rem", borderRadius: 8, background: "#0f172a", color: "#fff", border: "1px solid #334155" }}
            />
          </label>
          <label style={{ color: "#cbd5e1", fontSize: "0.85rem" }}>
            Type
            <select
              value={bookType}
              onChange={(e) => setBookType(e.target.value)}
              style={{ display: "block", marginTop: "0.3rem", padding: "0.5rem", borderRadius: 8, background: "#0f172a", color: "#fff", border: "1px solid #334155" }}
            >
              <option value="in-person">In-Person</option>
              <option value="telehealth">Telehealth</option>
              <option value="follow-up">Follow-Up</option>
            </select>
          </label>
          <button
            type="submit"
            disabled={bookingLoading}
            style={{
              padding: "0.55rem 1.15rem",
              borderRadius: 8,
              border: "none",
              background: "linear-gradient(135deg, #10b981, #0ea5e9)",
              color: "#fff",
              fontWeight: 600,
              cursor: bookingLoading ? "not-allowed" : "pointer",
            }}
          >
            {bookingLoading ? "Booking..." : "Book Appointment"}
          </button>
        </form>
      </section>

      {/* Appointments List */}
      <section>
        <h2 style={{ fontSize: "1.25rem", color: "#e2e8f0", marginBottom: "0.9rem" }}>Your Appointments</h2>
        {appointments.map((a) => {
          const badge = STATUS_COLORS[a.status] || STATUS_COLORS.scheduled;
          const isSelected = a.id === selectedApptId;
          return (
            <div
              key={a.id}
              onClick={() => setSelectedApptId(a.id)}
              style={{
                background: isSelected
                  ? "linear-gradient(135deg, rgba(14, 165, 233, 0.16), rgba(99, 102, 241, 0.14))"
                  : "rgba(15, 23, 42, 0.65)",
                border: isSelected ? "1.5px solid #38bdf8" : "1px solid rgba(148, 163, 184, 0.18)",
                padding: "1rem 1.2rem",
                borderRadius: 12,
                marginBottom: "0.75rem",
                cursor: "pointer",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                flexWrap: "wrap",
                gap: "0.75rem",
              }}
            >
              <div>
                <div style={{ fontWeight: 700, fontSize: "1.05rem", color: "#f8fafc" }}>
                  {a.doctor_name || a.doctors?.name}
                </div>
                <div style={{ color: "#94a3b8", fontSize: "0.88rem", marginTop: "0.2rem" }}>
                  {a.department} • {a.appointment_date} at {a.appointment_time} • {a.appointment_type}
                </div>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                <span
                  style={{
                    padding: "0.3rem 0.75rem",
                    borderRadius: 999,
                    fontSize: "0.78rem",
                    fontWeight: 700,
                    textTransform: "uppercase",
                    background: badge.bg,
                    border: `1px solid ${badge.border}`,
                    color: badge.text,
                  }}
                >
                  {a.status}
                </span>
                {a.status === "cancelled" && (
                  <button
                    onClick={(e) => handleDeleteCancelled(e, a.id)}
                    style={{
                      padding: "0.3rem 0.65rem",
                      borderRadius: 8,
                      border: "1px solid rgba(244, 63, 94, 0.45)",
                      background: "rgba(244, 63, 94, 0.18)",
                      color: "#fda4af",
                      fontSize: "0.78rem",
                      fontWeight: 600,
                      cursor: "pointer",
                    }}
                  >
                    Delete
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </section>
      </>
      )}
    </div>
  );
}
