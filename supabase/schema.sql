-- Hospital AI Voice Receptionist - Supabase Schema & RLS
-- Run this in your Supabase SQL Editor

-- 0. Patients table (for name + registered mobile login)
CREATE TABLE IF NOT EXISTS patients (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  phone TEXT NOT NULL UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE patients ENABLE ROW LEVEL SECURITY;

INSERT INTO patients (name, phone) VALUES
  ('Anitha Raj', '9876543210')
ON CONFLICT (phone) DO NOTHING;

-- 1. Doctors table
CREATE TABLE IF NOT EXISTS doctors (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  department TEXT NOT NULL,
  available_days TEXT[] NOT NULL DEFAULT ARRAY['Monday','Tuesday','Wednesday','Thursday','Friday'],
  slot_duration_minutes INT NOT NULL DEFAULT 30,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 2. Appointments table
CREATE TABLE IF NOT EXISTS appointments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  doctor_id UUID NOT NULL REFERENCES doctors(id),
  department TEXT NOT NULL,
  appointment_date DATE NOT NULL,
  appointment_time TIME NOT NULL,
  appointment_type TEXT NOT NULL DEFAULT 'in-person' CHECK (appointment_type IN ('in-person', 'telehealth', 'follow-up')),
  status TEXT NOT NULL DEFAULT 'scheduled' CHECK (status IN ('scheduled', 'confirmed', 'cancelled', 'rescheduled')),
  cancellation_reason TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Prevent double-booking for active appointments
CREATE UNIQUE INDEX IF NOT EXISTS idx_unique_active_slot
  ON appointments (doctor_id, appointment_date, appointment_time)
  WHERE status IN ('scheduled', 'confirmed', 'rescheduled');

-- 3. Appointment Audit History table
CREATE TABLE IF NOT EXISTS appointment_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  appointment_id UUID NOT NULL REFERENCES appointments(id) ON DELETE CASCADE,
  patient_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  action TEXT NOT NULL CHECK (action IN ('BOOK', 'CONFIRM', 'CANCEL', 'RESCHEDULE', 'ALTER', 'ESCALATE')),
  previous_data JSONB,
  new_data JSONB,
  reason TEXT,
  performed_by TEXT NOT NULL DEFAULT 'patient_voice_ai',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 4. Row Level Security (RLS)
ALTER TABLE doctors ENABLE ROW LEVEL SECURITY;
ALTER TABLE appointments ENABLE ROW LEVEL SECURITY;
ALTER TABLE appointment_history ENABLE ROW LEVEL SECURITY;

-- Doctors: readable by any authenticated user
CREATE POLICY "Doctors are viewable by authenticated users"
  ON doctors FOR SELECT
  TO authenticated
  USING (true);

-- Appointments: patients can only view/update their own appointments
CREATE POLICY "Patients can view own appointments"
  ON appointments FOR SELECT
  TO authenticated
  USING (auth.uid() = patient_id);

CREATE POLICY "Patients can insert own appointments"
  ON appointments FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = patient_id);

CREATE POLICY "Patients can update own appointments"
  ON appointments FOR UPDATE
  TO authenticated
  USING (auth.uid() = patient_id)
  WITH CHECK (auth.uid() = patient_id);

CREATE POLICY "Patients can delete own cancelled appointments"
  ON appointments FOR DELETE
  TO authenticated
  USING (auth.uid() = patient_id AND status = 'cancelled');

-- Appointment History: patients can view their own audit trail
CREATE POLICY "Patients can view own appointment history"
  ON appointment_history FOR SELECT
  TO authenticated
  USING (auth.uid() = patient_id);

-- Seed sample doctors
INSERT INTO doctors (name, department) VALUES
  ('Dr. Priya Sundaram', 'General Medicine'),
  ('Dr. Karthik Rajan', 'Cardiology'),
  ('Dr. Ananya Krishnan', 'Pediatrics'),
  ('Dr. Suresh Babu', 'Orthopedics')
ON CONFLICT DO NOTHING;
