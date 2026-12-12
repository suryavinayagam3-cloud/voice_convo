import React, { useState } from "react";
import { EmptyState } from "./UI.jsx";

export default function DoctorsView({ doctors = [] }) {
  const [search, setSearch] = useState("");
  const [deptFilter, setDeptFilter] = useState("all");

  const departments = Array.from(new Set(doctors.map((d) => d.department)));
  const filtered = doctors.filter((d) => {
    const matchesSearch = !search || d.name.toLowerCase().includes(search.toLowerCase()) || d.department.toLowerCase().includes(search.toLowerCase());
    const matchesDept = deptFilter === "all" || d.department === deptFilter;
    return matchesSearch && matchesDept;
  });

  return (
    <div className="card">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.75rem", marginBottom: "1.25rem" }}>
        <div>
          <h3 style={{ margin: "0 0 0.2rem", fontSize: "1.1rem", color: "var(--navy)" }}>Doctor Directory</h3>
          <p style={{ margin: 0, fontSize: "0.85rem", color: "var(--text-muted)" }}>Available specialists at CityCare Hospital</p>
        </div>
        <div style={{ display: "flex", gap: "0.6rem", flexWrap: "wrap" }}>
          <input className="input" style={{ width: 220 }} placeholder="Search doctor or specialty..." value={search} onChange={(e) => setSearch(e.target.value)} />
          <select className="select" style={{ width: 180 }} value={deptFilter} onChange={(e) => setDeptFilter(e.target.value)}>
            <option value="all">All Departments</option>
            {departments.map((dept) => (
              <option key={dept} value={dept}>{dept}</option>
            ))}
          </select>
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState title="No doctors found" description="Try clearing your search or department filter." />
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: "1rem" }}>
          {filtered.map((d) => (
            <div key={d.id} style={{ padding: "1.1rem", borderRadius: 10, border: "1px solid var(--border)", backgroundColor: "var(--bg)" }}>
              <div style={{ width: 40, height: 40, borderRadius: "50%", backgroundColor: "var(--navy)", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 700, marginBottom: "0.75rem" }}>
                {d.name.replace("Dr. ", "").charAt(0)}
              </div>
              <div style={{ fontWeight: 700, color: "var(--navy)", fontSize: "1rem" }}>{d.name}</div>
              <div style={{ fontSize: "0.85rem", color: "var(--teal)", fontWeight: 600, marginTop: "0.2rem" }}>{d.department}</div>
              {Array.isArray(d.available_days) && (
                <div style={{ fontSize: "0.78rem", color: "var(--text-muted)", marginTop: "0.5rem" }}>
                  Available: {d.available_days.join(", ")}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
