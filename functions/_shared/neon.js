import { neon } from '@neondatabase/serverless';

const initializedUrls = new Set();

export function hasNeonConfigured(env = {}) {
  return Boolean(String(env.DATABASE_URL || '').trim());
}

async function ensureStaffTable(sql, databaseUrl) {
  if (initializedUrls.has(databaseUrl)) return;

  await sql`
    CREATE TABLE IF NOT EXISTS staff_records (
      id BIGSERIAL PRIMARY KEY,
      ref_code TEXT,
      role TEXT NOT NULL,
      skill TEXT,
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
      salary_grade TEXT,
      medals TEXT,
      photo_data_url TEXT,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;

  await sql`ALTER TABLE staff_records ADD COLUMN IF NOT EXISTS skill TEXT`;
  await sql`ALTER TABLE staff_records ALTER COLUMN salary_grade DROP NOT NULL`;
  await sql`ALTER TABLE staff_records ALTER COLUMN medals DROP NOT NULL`;

  initializedUrls.add(databaseUrl);
}

export async function saveStaffToNeon(staff, env = {}) {
  const databaseUrl = String(env.DATABASE_URL || '').trim();
  if (!databaseUrl) {
    return { saved: false, skipped: true, recordId: null };
  }

  const sql = neon(databaseUrl);
  await ensureStaffTable(sql, databaseUrl);

  const gender = staff.gender === 'ស្រី' ? 'ស្រី' : 'ប្រុស';
  const rows = await sql`
    INSERT INTO staff_records (
      ref_code,
      role,
      skill,
      full_name_kh,
      full_name_lat,
      gender,
      civil_id,
      dob_text,
      pob,
      address,
      start_date_text,
      general_edu,
      degree,
      languages,
      salary_grade,
      medals,
      photo_data_url
    ) VALUES (
      ${String(staff.refCode || '').trim() || null},
      ${String(staff.role || '').trim()},
      ${String(staff.skill || '').trim() || null},
      ${String(staff.fullNameKh || '').trim()},
      ${String(staff.fullNameLat || '').trim() || null},
      ${gender},
      ${String(staff.civilId || '').trim()},
      ${String(staff.dobText || '').trim() || null},
      ${String(staff.pob || '').trim() || null},
      ${String(staff.address || '').trim() || null},
      ${String(staff.startDateText || '').trim() || null},
      ${String(staff.generalEdu || '').trim() || null},
      ${String(staff.degree || '').trim() || null},
      ${String(staff.languages || '').trim() || null},
      ${String(staff.salaryGrade || '').trim() || null},
      ${String(staff.medals || '').trim() || null},
      ${String(staff.photoDataUrl || '').trim() || null}
    )
    RETURNING id
  `;

  return {
    saved: true,
    skipped: false,
    recordId: rows[0] ? String(rows[0].id) : null
  };
}
