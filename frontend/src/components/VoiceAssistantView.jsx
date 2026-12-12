import React from "react";

export default function VoiceAssistantView({
  language,
  setLanguage,
  langMap,
  listening,
  voiceState,
  startListening,
  transcript,
  setTranscript,
  interpretText,
  statusMsg,
  aiReply,
  pendingIntent,
  setPendingIntent,
  appointments,
  selectedApptId,
  setSelectedApptId,
  newDate,
  setNewDate,
  newTime,
  setNewTime,
  newType,
  setNewType,
  executeConfirmedAction,
}) {
  const activeAppointments = appointments.filter((a) => a.status !== "cancelled");

  return (
    <div style={{ display: "grid", gap: "1.25rem" }}>
      <div className="card">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "1rem", marginBottom: "1.25rem" }}>
          <div>
            <h3 style={{ margin: "0 0 0.25rem", fontSize: "1.15rem", color: "var(--navy)" }}>AI Voice Receptionist</h3>
            <p style={{ margin: 0, fontSize: "0.85rem", color: "var(--text-muted)" }}>
              State: <strong>{voiceState}</strong> • Speak or type in English, Tamil, or Tanglish.
            </p>
          </div>
          <select className="select" style={{ width: 180 }} value={language} onChange={(e) => setLanguage(e.target.value)}>
            {Object.entries(langMap).map(([k, v]) => (
              <option key={k} value={k}>{v.label}</option>
            ))}
          </select>
        </div>

        {/* Large Microphone Interaction Area */}
        <div style={{ textAlign: "center", padding: "1.5rem 1rem", backgroundColor: "var(--bg)", borderRadius: 10, border: "1px solid var(--border)", marginBottom: "1.25rem" }}>
          <button
            onClick={startListening}
            disabled={listening}
            aria-label={listening ? "Listening" : "Tap to Speak with Receptionist"}
            className={`btn ${listening ? "btn-primary mic-active" : "btn-navy"}`}
            style={{
              width: 112,
              height: 112,
              borderRadius: "50%",
              padding: 0,
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              margin: "0 auto",
            }}
          >
            {listening ? (
              <div className="voice-wave" aria-hidden="true">
                <span /><span /><span /><span /><span />
              </div>
            ) : (
              <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z" />
                <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
                <line x1="12" x2="12" y1="19" y2="22" />
              </svg>
            )}
          </button>
          <div style={{ fontSize: "0.8rem", color: "var(--text-muted)", marginTop: "0.65rem" }}>
            {listening ? "Microphone is active. Recording will stop automatically when you finish speaking." : "Requires browser microphone permission."}
          </div>
        </div>

        {/* Chat-Bubble Conversation Thread */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "0.75rem",
            padding: "1.15rem",
            borderRadius: 14,
            backgroundImage: "linear-gradient(rgba(9, 13, 22, 0.72), rgba(9, 13, 22, 0.82)), url('/chat-bg.jpg')",
            backgroundSize: "cover",
            backgroundPosition: "center",
            border: "1px solid rgba(148, 163, 184, 0.22)",
            marginBottom: "1rem",
            minHeight: 160,
          }}
        >
          {!transcript && !aiReply ? (
            <div style={{ textAlign: "center", color: "var(--ink-muted)", fontSize: "0.86rem", padding: "1.25rem 0" }}>
              Tap the microphone or type below to start a conversation.
            </div>
          ) : (
            <>
              {transcript && (
                <div style={{ alignSelf: "flex-end", maxWidth: "82%", padding: "0.75rem 1rem", borderRadius: "16px 16px 4px 16px", background: "linear-gradient(135deg, #6366F1, #06B6D4)", color: "#FFFFFF", fontSize: "0.92rem", boxShadow: "0 4px 14px rgba(99, 102, 241, 0.25)" }}>
                  <div style={{ fontSize: "0.68rem", fontWeight: 700, opacity: 0.85, textTransform: "uppercase", marginBottom: "0.2rem" }}>You</div>
                  {transcript}
                </div>
              )}
              {aiReply && (
                <div style={{ alignSelf: "flex-start", maxWidth: "82%", padding: "0.75rem 1rem", borderRadius: "16px 16px 16px 4px", background: "rgba(30, 41, 59, 0.9)", border: "1px solid rgba(16, 185, 129, 0.35)", color: "#ECFDF5", fontSize: "0.92rem" }}>
                  <div style={{ fontSize: "0.68rem", fontWeight: 700, color: "#6EE7B7", textTransform: "uppercase", marginBottom: "0.2rem" }}>CityCare AI</div>
                  {aiReply}
                </div>
              )}
            </>
          )}
        </div>

        {/* Pill Composer Bar */}
        <div style={{ display: "flex", gap: "0.6rem", alignItems: "center", marginBottom: statusMsg ? "0.75rem" : 0 }}>
          <input
            className="input"
            type="text"
            value={transcript}
            onChange={(e) => setTranscript(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && interpretText()}
            placeholder="Type a message (e.g. 'Confirm my appointment', 'cancel 2026-12-15 10:30')"
            style={{ borderRadius: 999, padding: "0.7rem 1.1rem" }}
          />
          <button className="btn btn-primary" style={{ borderRadius: 999, padding: "0.7rem 1.35rem" }} onClick={() => interpretText()}>
            Send
          </button>
        </div>

        {statusMsg && (
          <div style={{ display: "inline-flex", alignItems: "center", gap: "0.45rem", fontSize: "0.8rem", color: "#7DD3FC" }}>
            <span style={{ width: 6, height: 6, borderRadius: "50%", backgroundColor: "#38BDF8" }} />
            {statusMsg}
          </div>
        )}
      </div>

      {/* Explicit Confirmation Card */}
      {pendingIntent && pendingIntent.intent !== "UNKNOWN" && (
        <div className="card" style={{ borderColor: "var(--teal)", borderWidth: 1.5 }}>
          <h4 style={{ margin: "0 0 0.9rem", color: "var(--navy)" }}>Confirm Action: {pendingIntent.intent}</h4>
          <div style={{ marginBottom: "0.9rem" }}>
            <label style={{ display: "block", fontSize: "0.82rem", fontWeight: 600, marginBottom: "0.3rem" }}>Target Appointment</label>
            <select className="select" value={selectedApptId} onChange={(e) => setSelectedApptId(e.target.value)}>
              {activeAppointments.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.doctor_name || a.doctors?.name} — {a.appointment_date} at {a.appointment_time} ({a.status})
                </option>
              ))}
            </select>
          </div>

          {(pendingIntent.intent === "RESCHEDULE" || pendingIntent.intent === "ALTER") && (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: "0.75rem", marginBottom: "1rem" }}>
              <div>
                <label style={{ display: "block", fontSize: "0.82rem", fontWeight: 600, marginBottom: "0.3rem" }}>New Date</label>
                <input className="input" type="date" value={newDate} onChange={(e) => setNewDate(e.target.value)} />
              </div>
              <div>
                <label style={{ display: "block", fontSize: "0.82rem", fontWeight: 600, marginBottom: "0.3rem" }}>New Time</label>
                <input className="input" type="time" value={newTime} onChange={(e) => setNewTime(e.target.value)} />
              </div>
              {pendingIntent.intent === "ALTER" && (
                <div>
                  <label style={{ display: "block", fontSize: "0.82rem", fontWeight: 600, marginBottom: "0.3rem" }}>Type</label>
                  <select className="select" value={newType} onChange={(e) => setNewType(e.target.value)}>
                    <option value="in-person">In-Person</option>
                    <option value="telehealth">Telehealth</option>
                    <option value="follow-up">Follow-Up</option>
                  </select>
                </div>
              )}
            </div>
          )}

          <div style={{ display: "flex", gap: "0.65rem" }}>
            <button className="btn btn-primary" onClick={executeConfirmedAction}>Confirm &amp; Update</button>
            <button className="btn btn-outline" onClick={() => setPendingIntent(null)}>Cancel</button>
          </div>
        </div>
      )}
    </div>
  );
}
