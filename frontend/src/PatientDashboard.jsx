import React from "react";
import { StatusBadge, EmptyState } from "./components/UI.jsx";

export default function PatientDashboard({ patient, appointments = [], doctors = [], history = [], onNavigate }) {
  const upcoming = appointments.filter((a) => ["scheduled", "confirmed", "rescheduled"].includes(a.status));
  const confirmed = appointments.filter((a) => a.status === "confirmed");
  const cancelled = appointments.filter((a) => a.status === "cancelled");

  const kpis = [
    { label: "Total Appointments", value: appointments.length, color: "var(--navy)" },
    { label: "Upcoming", value: upcoming.length, color: "var(--teal)" },
    { label: "Confirmed", value: confirmed.length, color: "var(--success-text)" },
    { label: "Cancelled", value: cancelled.length, color: "var(--error-text)" },
    { label: "Available Doctors", value: doctors.length, color: "var(--info-text)" },
  ];

  return (
    <div>
      <div style={{ marginBottom: "1.5rem" }}>
        <h2 style={{ margin: "0 0 0.25rem", fontSize: "1.4rem", color: "var(--navy)" }}>
          Welcome back, {patient.name}
        </h2>
        <p style={{ margin: 0, fontSize: "0.9rem", color: "var(--text-muted)" }}>
          Registered Mobile: <strong>{patient.maskedPhone}</strong> • Overview of your appointments and recent activity.
        </p>
      </div>

      {/* KPI Summary Cards */}
      <div className="kpi-grid">
        {kpis.map((k) => (
          <div key={k.label} className="card">
            <div style={{ fontSize: "0.82rem", color: "var(--text-muted)", fontWeight: 600, marginBottom: "0.4rem" }}>
              {k.label}
            </div>
            <div style={{ fontSize: "1.75rem", fontWeight: 700, color: k.color }}>{k.value}</div>
          </div>
        ))}
      </div>

      {/* Quick Actions */}
      <div className="card" style={{ marginBottom: "1.5rem", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "1rem" }}>
        <div>
          <div style={{ fontWeight: 700, color: "var(--navy)", marginBottom: "0.2rem" }}>Quick Actions</div>
          <div style={{ fontSize: "0.86rem", color: "var(--text-muted)" }}>Manage your visits or speak with the AI Voice Receptionist.</div>
        </div>
        <div style={{ display: "flex", gap: "0.65rem", flexWrap: "wrap" }}>
          <button className="btn btn-primary" onClick={() => onNavigate("voice")}>Open AI Voice Assistant</button>
          <button className="btn btn-navy" onClick={() => onNavigate("appointments")}>Manage Appointments</button>
          <button className="btn btn-outline" onClick={() => onNavigate("doctors")}>View Doctors</button>
        </div>
      </div>

      {/* Upcoming Appointments & Recent Activity */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: "1.25rem" }}>
        <div className="card">
          <h3 style={{ margin: "0 0 1rem", fontSize: "1.05rem", color: "var(--navy)" }}>Upcoming Appointments</h3>
          {upcoming.length === 0 ? (
            <EmptyState title="No upcoming appointments" description="Book a new appointment from the Appointments tab." />
          ) : (
            <div style={{ display: "grid", gap: "0.75rem" }}>
              {upcoming.slice(0, 4).map((a) => (
                <div key={a.id} style={{ padding: "0.75rem", borderRadius: 8, border: "1px solid var(--border)", display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.5rem" }}>
                  <div>
                    <div style={{ fontWeight: 600 }}>{a.doctor_name || a.doctors?.name}</div>
                    <div style={{ fontSize: "0.82rem", color: "var(--text-muted)" }}>
                      {a.department} • {a.appointment_date} at {a.appointment_time}
                    </div>
                  </div>
                  <StatusBadge status={a.status} />
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="card">
          <h3 style={{ margin: "0 0 1rem", fontSize: "1.05rem", color: "var(--navy)" }}>Recent Activity</h3>
          {history.length === 0 ? (
            <EmptyState title="No recent activity" description="Your appointment confirmations, changes, and bookings will appear here." />
          ) : (
            <div style={{ display: "grid", gap: "0.65rem" }}>
              {history.slice(0, 5).map((h) => (
                <div key={h.id} style={{ padding: "0.65rem 0.75rem", borderRadius: 8, backgroundColor: "var(--bg)", fontSize: "0.86rem" }}>
                  <strong style={{ color: "var(--navy)" }}>{h.action}</strong> —{" "}
                  <span style={{ color: "var(--text-muted)" }}>{new Date(h.created_at).toLocaleString()}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
