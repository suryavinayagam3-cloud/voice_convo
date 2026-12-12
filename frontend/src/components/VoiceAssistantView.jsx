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
            className={`btn ${listening ? "btn-primary mic-active" : "btn-navy"}`}
            style={{ padding: "0.9rem 1.75rem", fontSize: "1rem", borderRadius: 999 }}
          >
            {listening ? "Listening... Speak Now" : "Tap to Speak with Receptionist"}
          </button>
          <div style={{ fontSize: "0.8rem", color: "var(--text-muted)", marginTop: "0.65rem" }}>
            {listening ? "Microphone is active. Recording will stop automatically when you finish speaking." : "Requires browser microphone permission."}
          </div>
        </div>

        {/* Text Input Fallback */}
        <div style={{ display: "flex", gap: "0.6rem", marginBottom: "1rem" }}>
          <input
            className="input"
            type="text"
            value={transcript}
            onChange={(e) => setTranscript(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && interpretText()}
            placeholder="Or type your request (e.g. 'Confirm my appointment', 'cancel 2026-12-15 10:30')"
          />
          <button className="btn btn-primary" onClick={() => interpretText()}>Send</button>
        </div>

        {statusMsg && (
          <div style={{ padding: "0.65rem 0.9rem", borderRadius: 8, backgroundColor: "var(--info-bg)", color: "var(--info-text)", fontSize: "0.86rem", marginBottom: aiReply ? "0.75rem" : 0 }}>
            {statusMsg}
          </div>
        )}

        {aiReply && (
          <div style={{ padding: "0.85rem 1rem", borderRadius: 8, backgroundColor: "var(--success-bg)", color: "var(--success-text)", fontSize: "0.92rem" }}>
            <strong>AI Receptionist:</strong> {aiReply}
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
