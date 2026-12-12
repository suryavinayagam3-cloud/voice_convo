import { createClient } from "@supabase/supabase-js";
import dotenv from "dotenv";

dotenv.config();

const supabaseUrl = process.env.SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
export const isDemoMode =
  process.env.DEMO_MODE === "true" ||
  !supabaseUrl ||
  !serviceRoleKey ||
  supabaseUrl.includes("your-project");

export const supabase = !isDemoMode
  ? createClient(supabaseUrl, serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    })
  : null;

// In-memory store for DEMO_MODE / automated tests
export const demoStore = {
  patients: [
    {
      id: "demo-patient-1",
      name: "Anitha Raj",
      phone: "9876543210",
    },
  ],
  doctors: [
    { id: "doc-1", name: "Dr. Priya Sundaram", department: "General Medicine" },
    { id: "doc-2", name: "Dr. Karthik Rajan", department: "Cardiology" },
    { id: "doc-3", name: "Dr. Ananya Krishnan", department: "Pediatrics" },
    { id: "doc-4", name: "Dr. Suresh Babu", department: "Orthopedics" },
  ],
  appointments: [
    {
      id: "appt-101",
      patient_id: "demo-patient-1",
      doctor_id: "doc-1",
      doctor_name: "Dr. Priya Sundaram",
      department: "General Medicine",
      appointment_date: "2026-12-15",
      appointment_time: "10:30",
      appointment_type: "in-person",
      status: "scheduled",
      cancellation_reason: null,
      updated_at: new Date().toISOString(),
    },
  ],
  history: [],
};
