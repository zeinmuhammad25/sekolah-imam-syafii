-- Migrasi 0011: Tabel Angket Orang Tua & Penjajakan Infak Pendidikan
CREATE TABLE IF NOT EXISTS parent_surveys (
  id                TEXT PRIMARY KEY,
  student_name      TEXT NOT NULL,
  student_class     TEXT NOT NULL,     -- 'TK' | 'SD 1' | 'SD 2' | 'SD 3'
  parent_name       TEXT NOT NULL,
  keep_aspects      TEXT NOT NULL,     -- Hal yang perlu dipertahankan
  suggestions       TEXT NOT NULL,     -- Saran & masukan untuk pengelola/guru
  attitude          TEXT NOT NULL,     -- 'bersedia' | 'keberatan'
  objection_reason  TEXT,              -- Alasan jika memilih 'keberatan'
  created_at        INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_parent_surveys_created ON parent_surveys(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_parent_surveys_class ON parent_surveys(student_class);
CREATE INDEX IF NOT EXISTS idx_parent_surveys_attitude ON parent_surveys(attitude);
