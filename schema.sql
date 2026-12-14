-- Neon PostgreSQL schema for Kampong Chhnang Provincial Department of Culture and Fine Arts
CREATE TABLE IF NOT EXISTS staff_records (
  id BIGSERIAL PRIMARY KEY,
  ref_code TEXT,
  role TEXT NOT NULL,
  full_name_kh TEXT NOT NULL,
  full_name_lat TEXT,
  gender TEXT NOT NULL DEFAULT 'ប្រុស',
  civil_id TEXT NOT NULL,
  dob_text TEXT,
  pob TEXT,
  address TEXT,
  start_date_text TEXT,
  general_edu TEXT,
  degree TEXT,
  languages TEXT,
  salary_grade TEXT NOT NULL DEFAULT 'ចុងក្រោយ',
  medals TEXT NOT NULL DEFAULT 'ចុងក្រោយ',
  photo_data_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_staff_records_civil_id ON staff_records (civil_id);
CREATE INDEX IF NOT EXISTS idx_staff_records_created_at ON staff_records (created_at DESC);