import React, { useState } from "react";

export default function PatientLogin({ onLoginSuccess }) {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    const trimmedName = name.trim();
    const digits = phone.replace(/\D/g, "");
    if (!trimmedName) {
      setError("Please enter your registered full name.");
      return;
    }
    if (digits.length < 10) {
      setError("Please enter a valid 10-digit registered mobile number.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ name: trimmedName, phone }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Patient details not found. Please check your name and registered mobile number.");
        return;
      }
      onLoginSuccess(data.patient);
    } catch {
      setError("Unable to connect to the hospital server. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={{ minHeight: "100vh", backgroundColor: "var(--bg)", display: "flex", alignItems: "center", justifyContent: "center", padding: "1.5rem" }}>
      <div className="card" style={{ width: "100%", maxWidth: 440, padding: "2.25rem", boxShadow: "var(--shadow-md)" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", marginBottom: "1.5rem" }}>
          <div style={{ width: 44, height: 44, borderRadius: 10, backgroundColor: "var(--navy)", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "1.4rem", fontWeight: 800 }}>
            +
          </div>
          <div>
            <h1 style={{ margin: 0, fontSize: "1.35rem", color: "var(--navy)", fontWeight: 700 }}>CityCare Hospital</h1>
            <p style={{ margin: 0, fontSize: "0.85rem", color: "var(--text-muted)" }}>Patient Portal &amp; AI Receptionist</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} noValidate>
          <div style={{ marginBottom: "1rem" }}>
            <label htmlFor="patient-name" style={{ display: "block", fontSize: "0.85rem", fontWeight: 600, marginBottom: "0.35rem" }}>
              Patient Full Name
            </label>
            <input
              id="patient-name"
              className="input"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Anitha Raj"
              autoComplete="name"
              required
            />
          </div>

          <div style={{ marginBottom: "1.25rem" }}>
            <label htmlFor="patient-phone" style={{ display: "block", fontSize: "0.85rem", fontWeight: 600, marginBottom: "0.35rem" }}>
              Registered Mobile Number
            </label>
            <input
              id="patient-phone"
              className="input"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="e.g. 9876543210"
              autoComplete="tel"
              required
            />
          </div>

          {error && (
            <div role="alert" style={{ padding: "0.7rem 0.85rem", borderRadius: 8, backgroundColor: "var(--error-bg)", color: "var(--error-text)", fontSize: "0.85rem", marginBottom: "1rem" }}>
              {error}
            </div>
          )}

          <button type="submit" disabled={loading} className="btn btn-primary" style={{ width: "100%", padding: "0.75rem" }}>
            {loading ? "Verifying Patient..." : "Sign In to Patient Portal"}
          </button>
        </form>

        <p style={{ marginTop: "1.25rem", marginBottom: 0, fontSize: "0.78rem", color: "var(--text-muted)", textAlign: "center" }}>
          Demo patient: <strong>Anitha Raj</strong> / <strong>9876543210</strong>
        </p>
      </div>
    </div>
  );
}
