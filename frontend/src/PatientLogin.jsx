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
    <div
      style={{
        minHeight: "100vh",
        background: "linear-gradient(135deg, #f0f7ff 0%, #e0f2fe 50%, #f8fafc 100%)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "1.25rem",
        fontFamily: '"Inter", system-ui, -apple-system, sans-serif',
      }}
    >
      <div
        style={{
          width: "100%",
          maxWidth: 430,
          background: "#ffffff",
          borderRadius: 16,
          padding: "2rem",
          boxShadow: "0 12px 32px rgba(14, 116, 144, 0.12)",
          border: "1px solid #bae6fd",
        }}
      >
        {/* Hospital Branding */}
        <div style={{ textAlign: "center", marginBottom: "1.75rem" }}>
          <div
            style={{
              width: 52,
              height: 52,
              margin: "0 auto 0.75rem",
              borderRadius: 14,
              background: "linear-gradient(135deg, #0284c7, #38bdf8)",
              color: "#fff",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: "1.75rem",
              fontWeight: 800,
              boxShadow: "0 6px 16px rgba(2, 132, 199, 0.25)",
            }}
            aria-hidden="true"
          >
            +
          </div>
          <h1 style={{ margin: "0 0 0.25rem", fontSize: "1.5rem", color: "#0f172a", fontWeight: 700 }}>
            CityCare Hospital
          </h1>
          <p style={{ margin: 0, color: "#475569", fontSize: "0.9rem" }}>
            Patient Portal &amp; AI Voice Receptionist
          </p>
        </div>

        <form onSubmit={handleSubmit} noValidate>
          <div style={{ marginBottom: "1rem" }}>
            <label htmlFor="patient-name" style={{ display: "block", fontSize: "0.85rem", fontWeight: 600, color: "#1e293b", marginBottom: "0.35rem" }}>
              Patient Name
            </label>
            <input
              id="patient-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Anitha Raj"
              autoComplete="name"
              required
              style={{
                width: "100%",
                padding: "0.7rem 0.85rem",
                borderRadius: 10,
                border: "1px solid #cbd5e1",
                background: "#f8fafc",
                color: "#0f172a",
                fontSize: "0.95rem",
                outline: "none",
              }}
            />
          </div>

          <div style={{ marginBottom: "1.25rem" }}>
            <label htmlFor="patient-phone" style={{ display: "block", fontSize: "0.85rem", fontWeight: 600, color: "#1e293b", marginBottom: "0.35rem" }}>
              Registered Mobile Number
            </label>
            <input
              id="patient-phone"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="e.g. 9876543210"
              autoComplete="tel"
              required
              style={{
                width: "100%",
                padding: "0.7rem 0.85rem",
                borderRadius: 10,
                border: "1px solid #cbd5e1",
                background: "#f8fafc",
                color: "#0f172a",
                fontSize: "0.95rem",
                outline: "none",
              }}
            />
          </div>

          {error && (
            <div
              role="alert"
              style={{
                padding: "0.7rem 0.85rem",
                borderRadius: 10,
                background: "#fef2f2",
                border: "1px solid #fecaca",
                color: "#b91c1c",
                fontSize: "0.85rem",
                marginBottom: "1rem",
              }}
            >
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            style={{
              width: "100%",
              padding: "0.8rem",
              borderRadius: 10,
              border: "none",
              background: loading ? "#7dd3fc" : "linear-gradient(135deg, #0284c7, #0ea5e9)",
              color: "#ffffff",
              fontSize: "0.98rem",
              fontWeight: 600,
              cursor: loading ? "not-allowed" : "pointer",
              boxShadow: "0 6px 16px rgba(2, 132, 199, 0.25)",
            }}
          >
            {loading ? "Verifying Patient..." : "Login to Patient Portal"}
          </button>
        </form>

        <p style={{ marginTop: "1.1rem", marginBottom: 0, fontSize: "0.78rem", color: "#64748b", textAlign: "center" }}>
          Demo credentials: <strong>Anitha Raj</strong> / <strong>9876543210</strong>
        </p>
      </div>
    </div>
  );
}
