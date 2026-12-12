import React from "react";

export default function PatientDashboard({ patient, appointments = [], history = [], onLogout, onOpenVoice, showVoice }) {
  return (
    <div
      style={{
        background: "#ffffff",
        color: "#0f172a",
        borderRadius: 16,
        padding: "1.5rem",
        border: "1px solid #bae6fd",
        boxShadow: "0 10px 25px rgba(2, 132, 199, 0.08)",
        marginBottom: "1.75rem",
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "1rem", borderBottom: "1px solid #e2e8f0", paddingBottom: "1rem", marginBottom: "1.25rem" }}>
        <div>
          <h2 style={{ margin: "0 0 0.25rem", fontSize: "1.3rem", color: "#0369a1" }}>
            Welcome, {patient.name}
          </h2>
          <p style={{ margin: 0, fontSize: "0.88rem", color: "#475569" }}>
            Registered Mobile: <strong>{patient.maskedPhone}</strong>
          </p>
        </div>
        <div style={{ display: "flex", gap: "0.6rem", flexWrap: "wrap" }}>
          <button
            onClick={onOpenVoice}
            style={{
              padding: "0.55rem 1rem",
              borderRadius: 8,
              border: "none",
              background: "linear-gradient(135deg, #0284c7, #0ea5e9)",
              color: "#fff",
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            {showVoice ? "Hide Voice Receptionist" : "Open Voice Receptionist"}
          </button>
          <button
            onClick={onLogout}
            style={{
              padding: "0.55rem 1rem",
              borderRadius: 8,
              border: "1px solid #cbd5e1",
              background: "#f8fafc",
              color: "#334155",
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            Logout
          </button>
        </div>
      </div>

      <h3 style={{ margin: "0 0 0.75rem", fontSize: "1.05rem", color: "#1e293b" }}>
        Upcoming Appointments ({appointments.length})
      </h3>
      {appointments.length === 0 ? (
        <p style={{ color: "#64748b", fontSize: "0.9rem" }}>No appointments found.</p>
      ) : (
        <div style={{ display: "grid", gap: "0.6rem", marginBottom: "1.25rem" }}>
          {appointments.map((a) => (
            <div
              key={a.id}
              style={{
                padding: "0.85rem 1rem",
                borderRadius: 10,
                background: "#f0f9ff",
                border: "1px solid #bae6fd",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                flexWrap: "wrap",
                gap: "0.5rem",
              }}
            >
              <div>
                <div style={{ fontWeight: 700, color: "#0f172a" }}>{a.doctor_name || a.doctors?.name}</div>
                <div style={{ fontSize: "0.85rem", color: "#475569" }}>
                  {a.department} • {a.appointment_date} at {a.appointment_time} ({a.appointment_type})
                </div>
              </div>
              <span
                style={{
                  padding: "0.25rem 0.65rem",
                  borderRadius: 999,
                  fontSize: "0.75rem",
                  fontWeight: 700,
                  textTransform: "uppercase",
                  background: "#e0f2fe",
                  color: "#0369a1",
                }}
              >
                {a.status}
              </span>
            </div>
          ))}
        </div>
      )}

      <h3 style={{ margin: "0 0 0.6rem", fontSize: "1.05rem", color: "#1e293b" }}>
        Appointment History ({history.length})
      </h3>
      {history.length === 0 ? (
        <p style={{ color: "#64748b", fontSize: "0.88rem", margin: 0 }}>No recent appointment changes.</p>
      ) : (
        <ul style={{ margin: 0, paddingLeft: "1.2rem", color: "#475569", fontSize: "0.88rem" }}>
          {history.map((h) => (
            <li key={h.id}>
              <strong>{h.action}</strong> — {new Date(h.created_at).toLocaleString()}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
