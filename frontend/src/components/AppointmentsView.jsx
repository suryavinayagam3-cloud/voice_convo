import React, { useState } from "react";
import { StatusBadge, EmptyState } from "./UI.jsx";

export default function AppointmentsView({
  appointments = [],
  doctors = [],
  onBook,
  onDeleteCancelled,
  bookingLoading,
}) {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [doctorId, setDoctorId] = useState(doctors[0]?.id || "");
  const [date, setDate] = useState("2026-12-20");
  const [time, setTime] = useState("10:00");
  const [type, setType] = useState("in-person");

  const filtered = appointments.filter((a) => {
    const docName = (a.doctor_name || a.doctors?.name || "").toLowerCase();
    const dept = (a.department || "").toLowerCase();
    const matchesSearch = !search || docName.includes(search.toLowerCase()) || dept.includes(search.toLowerCase()) || a.appointment_date.includes(search);
    const matchesStatus = statusFilter === "all" || a.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  function handleSubmit(e) {
    e.preventDefault();
    const targetDoc = doctorId || doctors[0]?.id;
    if (!targetDoc) return;
    onBook({ doctor_id: targetDoc, appointment_date: date, appointment_time: time, appointment_type: type });
  }

  return (
    <div style={{ display: "grid", gap: "1.5rem" }}>
      {/* Book New Appointment */}
      <div className="card">
        <h3 style={{ margin: "0 0 1rem", fontSize: "1.08rem", color: "var(--navy)" }}>Book New Appointment</h3>
        <form onSubmit={handleSubmit} style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))", gap: "0.85rem", alignItems: "end" }}>
          <div>
            <label style={{ display: "block", fontSize: "0.82rem", fontWeight: 600, marginBottom: "0.3rem" }}>Doctor</label>
            <select className="select" value={doctorId || doctors[0]?.id || ""} onChange={(e) => setDoctorId(e.target.value)}>
              {doctors.map((d) => (
                <option key={d.id} value={d.id}>{d.name} ({d.department})</option>
              ))}
            </select>
          </div>
          <div>
            <label style={{ display: "block", fontSize: "0.82rem", fontWeight: 600, marginBottom: "0.3rem" }}>Date</label>
            <input className="input" type="date" value={date} onChange={(e) => setDate(e.target.value)} required />
          </div>
          <div>
            <label style={{ display: "block", fontSize: "0.82rem", fontWeight: 600, marginBottom: "0.3rem" }}>Time</label>
            <input className="input" type="time" value={time} onChange={(e) => setTime(e.target.value)} required />
          </div>
          <div>
            <label style={{ display: "block", fontSize: "0.82rem", fontWeight: 600, marginBottom: "0.3rem" }}>Type</label>
            <select className="select" value={type} onChange={(e) => setType(e.target.value)}>
              <option value="in-person">In-Person</option>
              <option value="telehealth">Telehealth</option>
              <option value="follow-up">Follow-Up</option>
            </select>
          </div>
          <button type="submit" disabled={bookingLoading} className="btn btn-primary" style={{ height: 40 }}>
            {bookingLoading ? "Booking..." : "Book Appointment"}
          </button>
        </form>
      </div>

      {/* Appointment List with Search & Filter */}
      <div className="card">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.75rem", marginBottom: "1rem" }}>
          <h3 style={{ margin: 0, fontSize: "1.08rem", color: "var(--navy)" }}>Your Appointments ({filtered.length})</h3>
          <div style={{ display: "flex", gap: "0.6rem", flexWrap: "wrap" }}>
            <input
              className="input"
              style={{ width: 220 }}
              placeholder="Search doctor, dept, date..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <select className="select" style={{ width: 150 }} value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
              <option value="all">All Statuses</option>
              <option value="scheduled">Scheduled</option>
              <option value="confirmed">Confirmed</option>
              <option value="rescheduled">Rescheduled</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </div>
        </div>

        {filtered.length === 0 ? (
          <EmptyState title="No matching appointments" description="Try adjusting your search or filter, or book a new appointment above." />
        ) : (
          <div style={{ display: "grid", gap: "0.75rem" }}>
            {filtered.map((a) => (
              <div
                key={a.id}
                style={{
                  padding: "0.95rem 1rem",
                  borderRadius: 8,
                  border: "1px solid var(--border)",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  flexWrap: "wrap",
                  gap: "0.75rem",
                }}
              >
                <div>
                  <div style={{ fontWeight: 700, color: "var(--navy)" }}>{a.doctor_name || a.doctors?.name}</div>
                  <div style={{ fontSize: "0.85rem", color: "var(--text-muted)", marginTop: "0.2rem" }}>
                    {a.department} • {a.appointment_date} at {a.appointment_time} • {a.appointment_type}
                  </div>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                  <StatusBadge status={a.status} />
                  {a.status === "cancelled" && (
                    <button className="btn btn-danger" style={{ padding: "0.3rem 0.7rem", fontSize: "0.8rem" }} onClick={() => onDeleteCancelled(a.id)}>
                      Delete
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
