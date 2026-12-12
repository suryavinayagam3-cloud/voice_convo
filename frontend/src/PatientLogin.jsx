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
    <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", padding: "1.5rem" }}>
      <div className="card" style={{ width: "100%", maxWidth: 440, padding: "2.25rem", boxShadow: "var(--shadow-md)" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "0.85rem", marginBottom: "1.75rem" }}>
          <div style={{ width: 46, height: 46, borderRadius: 12, backgroundColor: "#0B0F19", border: "1px solid rgba(148, 163, 184, 0.3)", color: "#F8FAFC", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "1.5rem", fontWeight: 800, boxShadow: "0 8px 20px rgba(0, 0, 0, 0.45)" }}>
            +
          </div>
          <div>
            <h1 style={{ margin: 0, fontSize: "1.4rem", fontWeight: 800, background: "linear-gradient(90deg, #F8FAFC, #7DD3FC, #6EE7B7)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>
              CityCare Hospital
            </h1>
            <p style={{ margin: 0, fontSize: "0.85rem", color: "var(--ink-muted)" }}>Patient Portal &amp; AI Receptionist</p>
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
            <div role="alert" style={{ padding: "0.7rem 0.85rem", borderRadius: 10, backgroundColor: "var(--error-bg)", color: "var(--error-text)", fontSize: "0.85rem", marginBottom: "1rem", border: "1px solid rgba(244, 63, 94, 0.35)" }}>
              {error}
            </div>
          )}

          <button type="submit" disabled={loading} className="btn btn-primary" style={{ width: "100%", padding: "0.78rem" }}>
            {loading ? "Verifying Patient..." : "Sign In to Patient Portal"}
          </button>
        </form>

        <p style={{ marginTop: "1.25rem", marginBottom: 0, fontSize: "0.78rem", color: "var(--ink-muted)", textAlign: "center" }}>
          Demo patient: <strong style={{ color: "#E2E8F0" }}>Anitha Raj</strong> / <strong style={{ color: "#E2E8F0" }}>9876543210</strong>
        </p>
      </div>
    </div>
  );
}
