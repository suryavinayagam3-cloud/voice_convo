import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import { supabase, isDemoMode, demoStore } from "./db.js";
import { extractIntentFallback } from "./intentFallback.js";
import {
  COOKIE_NAME,
  checkRateLimit,
  normalizePhone,
  maskPhone,
  signSessionToken,
  verifySessionToken,
  parseCookies,
} from "./authSession.js";

dotenv.config();

export const app = express();
const allowedOrigins = process.env.ALLOWED_ORIGIN
  ? process.env.ALLOWED_ORIGIN.split(",").map((o) => o.trim())
  : true;
app.use(cors({ origin: allowedOrigins, credentials: true }));
app.use(express.json());

const AI_SERVICE_URL = process.env.AI_SERVICE_URL || "";

// Auth middleware: verifies HttpOnly cookie session, Supabase JWT, or demo-patient-1 in DEMO_MODE
async function requirePatient(req, res, next) {
  const cookies = parseCookies(req.headers.cookie || "");
  const session = verifySessionToken(cookies[COOKIE_NAME]);
  if (session?.id) {
    req.patient = session;
    return next();
  }
  if (isDemoMode) {
    req.patient = { id: req.headers["x-demo-patient"] || "demo-patient-1", name: "Anitha Raj", phone: "9876543210" };
    return next();
  }
  const authHeader = req.headers.authorization || "";
  const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : null;
  if (!token) {
    return res.status(401).json({ error: "Missing patient authentication token" });
  }
  const { data, error } = await supabase.auth.getUser(token);
  if (error || !data?.user) {
    return res.status(401).json({ error: "Invalid or expired patient session" });
  }
  req.patient = { id: data.user.id };
  next();
}

// Patient Login (Name + Registered Mobile Number)
app.post("/api/auth/login", async (req, res) => {
  const ip = req.ip || req.socket?.remoteAddress || "unknown";
  if (!checkRateLimit(ip)) {
    return res.status(429).json({ error: "Too many login attempts. Please try again later." });
  }

  const name = String(req.body?.name || "").trim();
  const phone = normalizePhone(req.body?.phone || "");
  if (!name || phone.length < 10) {
    return res.status(400).json({ error: "Please enter a valid patient name and 10-digit mobile number." });
  }

  let matchedPatient = null;
  if (isDemoMode) {
    matchedPatient = demoStore.patients.find(
      (p) => p.name.toLowerCase() === name.toLowerCase() && normalizePhone(p.phone) === phone
    );
  } else {
    const { data, error } = await supabase
      .from("patients")
      .select("id, name, phone")
      .ilike("name", name)
      .limit(10);
    if (!error && Array.isArray(data)) {
      matchedPatient = data.find((p) => normalizePhone(p.phone) === phone) || null;
    }
  }

  if (!matchedPatient) {
    return res.status(401).json({
      error: "Patient details not found. Please check your name and registered mobile number.",
    });
  }

  const sessionPayload = {
    id: matchedPatient.id,
    name: matchedPatient.name,
    maskedPhone: maskPhone(matchedPatient.phone),
  };
  const token = signSessionToken(sessionPayload);

  res.cookie(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: 2 * 60 * 60 * 1000,
    path: "/",
  });

  res.json({
    patient: sessionPayload,
    otpRequired: false,
    otpNotice: "OTP delivery is not configured in this environment.",
  });
});

app.get("/api/auth/me", (req, res) => {
  const cookies = parseCookies(req.headers.cookie || "");
  const session = verifySessionToken(cookies[COOKIE_NAME]);
  if (!session) return res.status(401).json({ error: "Not authenticated" });
  res.json({ patient: { id: session.id, name: session.name, maskedPhone: session.maskedPhone } });
});

app.post("/api/auth/logout", (req, res) => {
  res.clearCookie(COOKIE_NAME, { path: "/" });
  res.json({ ok: true });
});

app.get("/api/health", (req, res) => {
  res.json({ status: "ok", demoMode: isDemoMode });
});

app.get("/api/doctors", requirePatient, async (req, res) => {
  if (isDemoMode) return res.json({ doctors: demoStore.doctors });
  const { data, error } = await supabase.from("doctors").select("*");
  if (error) return res.status(500).json({ error: error.message });
  res.json({ doctors: data });
});

app.get("/api/appointments", requirePatient, async (req, res) => {
  if (isDemoMode) {
    const list = demoStore.appointments.filter((a) => a.patient_id === req.patient.id);
    return res.json({ appointments: list, history: demoStore.history.filter((h) => h.patient_id === req.patient.id) });
  }
  const { data, error } = await supabase
    .from("appointments")
    .select("*, doctors(name, department)")
    .eq("patient_id", req.patient.id)
    .order("appointment_date", { ascending: true });
  if (error) return res.status(500).json({ error: error.message });
  res.json({ appointments: data });
});

// Voice intent interpretation (calls local Python/Qwen3 service, falls back deterministically)
app.post("/api/voice/interpret", requirePatient, async (req, res) => {
  const { text, language = "en" } = req.body || {};
  if (!text) return res.status(400).json({ error: "Text is required" });

  if (AI_SERVICE_URL) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 4000);
      const aiResp = await fetch(`${AI_SERVICE_URL}/intent`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text, language }),
        signal: controller.signal,
      });
      clearTimeout(timer);
      if (aiResp.ok) {
        const parsed = await aiResp.json();
        return res.json({ source: "local_qwen3", ...parsed });
      }
    } catch {
      // Fallback to deterministic extractor
    }
  }

  const fallback = extractIntentFallback(text, language);
  res.json({ source: "deterministic_fallback", ...fallback });
});

async function getOwnedAppointment(appointmentId, patientId) {
  if (isDemoMode) {
    return demoStore.appointments.find((a) => a.id === appointmentId && a.patient_id === patientId) || null;
  }
  const { data } = await supabase
    .from("appointments")
    .select("*")
    .eq("id", appointmentId)
    .eq("patient_id", patientId)
    .single();
  return data || null;
}

async function logHistory({ appointment_id, patient_id, action, previous_data, new_data, reason }) {
  const entry = {
    id: `hist-${Date.now()}`,
    appointment_id,
    patient_id,
    action,
    previous_data,
    new_data,
    reason: reason || null,
    performed_by: "patient_voice_ai",
    created_at: new Date().toISOString(),
  };
  if (isDemoMode) {
    demoStore.history.unshift(entry);
    return;
  }
  await supabase.from("appointment_history").insert(entry);
}

// 0. BOOK NEW APPOINTMENT
app.post("/api/appointments/book", requirePatient, async (req, res) => {
  const { doctor_id, appointment_date, appointment_time, appointment_type = "in-person" } = req.body || {};
  if (!doctor_id || !appointment_date || !appointment_time) {
    return res.status(400).json({ error: "Doctor, date, and time are required to book an appointment." });
  }

  if (isDemoMode) {
    const doc = demoStore.doctors.find((d) => d.id === doctor_id);
    if (!doc) return res.status(404).json({ error: "Selected doctor not found." });

    const conflict = demoStore.appointments.find(
      (a) =>
        a.doctor_id === doctor_id &&
        a.appointment_date === appointment_date &&
        a.appointment_time === appointment_time &&
        ["scheduled", "confirmed", "rescheduled"].includes(a.status)
    );
    if (conflict) {
      return res.status(409).json({ error: "Selected slot is already booked. Please choose another time." });
    }

    const newAppt = {
      id: `appt-${Date.now()}`,
      patient_id: req.patient.id,
      doctor_id: doc.id,
      doctor_name: doc.name,
      department: doc.department,
      appointment_date,
      appointment_time,
      appointment_type,
      status: "scheduled",
      cancellation_reason: null,
      updated_at: new Date().toISOString(),
    };
    demoStore.appointments.push(newAppt);
    await logHistory({
      appointment_id: newAppt.id,
      patient_id: req.patient.id,
      action: "BOOK",
      previous_data: null,
      new_data: newAppt,
    });
    return res.status(201).json({ appointment: newAppt, message: "Appointment booked successfully." });
  }

  const { data: doc } = await supabase.from("doctors").select("*").eq("id", doctor_id).single();
  if (!doc) return res.status(404).json({ error: "Selected doctor not found." });

  const { data: conflicts } = await supabase
    .from("appointments")
    .select("id")
    .eq("doctor_id", doctor_id)
    .eq("appointment_date", appointment_date)
    .eq("appointment_time", appointment_time)
    .in("status", ["scheduled", "confirmed", "rescheduled"]);
  if (conflicts && conflicts.length > 0) {
    return res.status(409).json({ error: "Selected slot is already booked. Please choose another time." });
  }

  const { data: created, error } = await supabase
    .from("appointments")
    .insert({
      patient_id: req.patient.id,
      doctor_id: doc.id,
      department: doc.department,
      appointment_date,
      appointment_time,
      appointment_type,
      status: "scheduled",
    })
    .select()
    .single();
  if (error) return res.status(500).json({ error: error.message });

  await logHistory({
    appointment_id: created.id,
    patient_id: req.patient.id,
    action: "BOOK",
    previous_data: null,
    new_data: created,
  });

  res.status(201).json({ appointment: created, message: "Appointment booked successfully." });
});

// 1. CONFIRM
app.post("/api/appointments/:id/confirm", requirePatient, async (req, res) => {
  const { confirmed } = req.body || {};
  if (confirmed !== true) {
    return res.status(400).json({ error: "Explicit patient confirmation is required" });
  }
  const appt = await getOwnedAppointment(req.params.id, req.patient.id);
  if (!appt) return res.status(404).json({ error: "Appointment not found" });
  if (appt.status === "cancelled") {
    return res.status(400).json({ error: "Appointment is already cancelled and cannot be modified." });
  }

  const previous = { ...appt };
  if (isDemoMode) {
    appt.status = "confirmed";
    appt.updated_at = new Date().toISOString();
  } else {
    const { error } = await supabase
      .from("appointments")
      .update({ status: "confirmed", updated_at: new Date().toISOString() })
      .eq("id", appt.id)
      .eq("patient_id", req.patient.id);
    if (error) return res.status(500).json({ error: error.message });
    appt.status = "confirmed";
  }

  await logHistory({
    appointment_id: appt.id,
    patient_id: req.patient.id,
    action: "CONFIRM",
    previous_data: previous,
    new_data: appt,
  });
  res.json({ appointment: appt, message: "Appointment confirmed." });
});

// 2. CANCEL
app.post("/api/appointments/:id/cancel", requirePatient, async (req, res) => {
  const { confirmed, reason } = req.body || {};
  if (confirmed !== true) {
    return res.status(400).json({ error: "Explicit patient confirmation is required" });
  }
  const appt = await getOwnedAppointment(req.params.id, req.patient.id);
  if (!appt) return res.status(404).json({ error: "Appointment not found" });
  if (appt.status === "cancelled") {
    return res.status(400).json({ error: "Appointment is already cancelled and cannot be modified." });
  }

  const previous = { ...appt };
  if (isDemoMode) {
    appt.status = "cancelled";
    appt.cancellation_reason = reason || "Cancelled by patient via voice receptionist";
    appt.updated_at = new Date().toISOString();
  } else {
    const { error } = await supabase
      .from("appointments")
      .update({
        status: "cancelled",
        cancellation_reason: reason || "Cancelled by patient via voice receptionist",
        updated_at: new Date().toISOString(),
      })
      .eq("id", appt.id)
      .eq("patient_id", req.patient.id);
    if (error) return res.status(500).json({ error: error.message });
    appt.status = "cancelled";
  }

  await logHistory({
    appointment_id: appt.id,
    patient_id: req.patient.id,
    action: "CANCEL",
    previous_data: previous,
    new_data: appt,
    reason,
  });
  res.json({ appointment: appt, message: "Appointment cancelled." });
});

// 3. RESCHEDULE (with double-booking check)
app.post("/api/appointments/:id/reschedule", requirePatient, async (req, res) => {
  const { confirmed, appointment_date, appointment_time } = req.body || {};
  if (confirmed !== true) {
    return res.status(400).json({ error: "Explicit patient confirmation is required" });
  }
  if (!appointment_date || !appointment_time) {
    return res.status(400).json({ error: "New appointment_date and appointment_time are required" });
  }
  const appt = await getOwnedAppointment(req.params.id, req.patient.id);
  if (!appt) return res.status(404).json({ error: "Appointment not found" });
  if (appt.status === "cancelled") {
    return res.status(400).json({ error: "Appointment is already cancelled and cannot be modified." });
  }

  // Check doctor availability / prevent double booking
  if (isDemoMode) {
    const conflict = demoStore.appointments.find(
      (a) =>
        a.id !== appt.id &&
        a.doctor_id === appt.doctor_id &&
        a.appointment_date === appointment_date &&
        a.appointment_time === appointment_time &&
        ["scheduled", "confirmed", "rescheduled"].includes(a.status)
    );
    if (conflict) {
      return res.status(409).json({ error: "Selected slot is already booked. Please choose another time." });
    }
    const previous = { ...appt };
    appt.appointment_date = appointment_date;
    appt.appointment_time = appointment_time;
    appt.status = "rescheduled";
    appt.updated_at = new Date().toISOString();
    await logHistory({
      appointment_id: appt.id,
      patient_id: req.patient.id,
      action: "RESCHEDULE",
      previous_data: previous,
      new_data: appt,
    });
    return res.json({ appointment: appt, message: "Appointment rescheduled." });
  }

  const { data: conflicts } = await supabase
    .from("appointments")
    .select("id")
    .eq("doctor_id", appt.doctor_id)
    .eq("appointment_date", appointment_date)
    .eq("appointment_time", appointment_time)
    .in("status", ["scheduled", "confirmed", "rescheduled"])
    .neq("id", appt.id);

  if (conflicts && conflicts.length > 0) {
    return res.status(409).json({ error: "Selected slot is already booked. Please choose another time." });
  }

  const previous = { ...appt };
  const { error } = await supabase
    .from("appointments")
    .update({
      appointment_date,
      appointment_time,
      status: "rescheduled",
      updated_at: new Date().toISOString(),
    })
    .eq("id", appt.id)
    .eq("patient_id", req.patient.id);
  if (error) return res.status(500).json({ error: error.message });

  await logHistory({
    appointment_id: appt.id,
    patient_id: req.patient.id,
    action: "RESCHEDULE",
    previous_data: previous,
    new_data: { ...appt, appointment_date, appointment_time, status: "rescheduled" },
  });
  res.json({ appointment: { ...appt, appointment_date, appointment_time, status: "rescheduled" }, message: "Appointment rescheduled." });
});

// 4. ALTER DETAILS
app.post("/api/appointments/:id/alter", requirePatient, async (req, res) => {
  const { confirmed, doctor_id, department, appointment_date, appointment_time, appointment_type } = req.body || {};
  if (confirmed !== true) {
    return res.status(400).json({ error: "Explicit patient confirmation is required" });
  }
  const appt = await getOwnedAppointment(req.params.id, req.patient.id);
  if (!appt) return res.status(404).json({ error: "Appointment not found" });
  if (appt.status === "cancelled") {
    return res.status(400).json({ error: "Appointment is already cancelled and cannot be modified." });
  }

  const previous = { ...appt };
  const updates = {
    ...(doctor_id ? { doctor_id } : {}),
    ...(department ? { department } : {}),
    ...(appointment_date ? { appointment_date } : {}),
    ...(appointment_time ? { appointment_time } : {}),
    ...(appointment_type ? { appointment_type } : {}),
    updated_at: new Date().toISOString(),
  };

  if (isDemoMode) {
    Object.assign(appt, updates);
    if (doctor_id) {
      const doc = demoStore.doctors.find((d) => d.id === doctor_id);
      if (doc) appt.doctor_name = doc.name;
    }
  } else {
    const { error } = await supabase
      .from("appointments")
      .update(updates)
      .eq("id", appt.id)
      .eq("patient_id", req.patient.id);
    if (error) return res.status(500).json({ error: error.message });
    Object.assign(appt, updates);
  }

  await logHistory({
    appointment_id: appt.id,
    patient_id: req.patient.id,
    action: "ALTER",
    previous_data: previous,
    new_data: appt,
  });
  res.json({ appointment: appt, message: "Appointment details updated." });
});

// 5. ESCALATE TO HUMAN RECEPTIONIST
app.post("/api/appointments/:id/escalate", requirePatient, async (req, res) => {
  const appt = await getOwnedAppointment(req.params.id, req.patient.id);
  if (!appt) return res.status(404).json({ error: "Appointment not found" });
  if (appt.status === "cancelled") {
    return res.status(400).json({ error: "Appointment is already cancelled and cannot be modified." });
  }

  await logHistory({
    appointment_id: appt.id,
    patient_id: req.patient.id,
    action: "ESCALATE",
    previous_data: appt,
    new_data: appt,
    reason: req.body?.reason || "Patient requested human receptionist",
  });
  res.json({ escalated: true, message: "A human receptionist has been notified and will assist you shortly." });
});

// 6. DELETE CANCELLED APPOINTMENT
app.delete("/api/appointments/:id", requirePatient, async (req, res) => {
  const appt = await getOwnedAppointment(req.params.id, req.patient.id);
  if (!appt) return res.status(404).json({ error: "Appointment not found" });
  if (appt.status !== "cancelled") {
    return res.status(400).json({ error: "Only cancelled appointments can be deleted." });
  }

  if (isDemoMode) {
    const idx = demoStore.appointments.findIndex((a) => a.id === appt.id && a.patient_id === req.patient.id);
    if (idx !== -1) demoStore.appointments.splice(idx, 1);
  } else {
    const { error } = await supabase
      .from("appointments")
      .delete()
      .eq("id", appt.id)
      .eq("patient_id", req.patient.id);
    if (error) return res.status(500).json({ error: error.message });
  }

  res.json({ deleted: true, message: "Cancelled appointment deleted." });
});

const PORT = process.env.PORT || 4000;
if (process.env.NODE_ENV !== "test" && !process.env.VERCEL) {
  app.listen(PORT, () => {
    console.log(`Hospital Voice Backend running on http://localhost:${PORT} (demoMode=${isDemoMode})`);
  });
}
