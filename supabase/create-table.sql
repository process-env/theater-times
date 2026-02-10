-- Run this in Supabase SQL Editor to create the showtimes table

CREATE TABLE IF NOT EXISTS showtimes (
  id BIGSERIAL PRIMARY KEY,
  theater_name TEXT NOT NULL,
  movie_title TEXT NOT NULL,
  auditorium TEXT NOT NULL,
  start_time TIMESTAMPTZ NOT NULL,
  end_time TIMESTAMPTZ NOT NULL,
  language TEXT NOT NULL DEFAULT 'EN',
  format TEXT NOT NULL DEFAULT '2D',
  rating TEXT NOT NULL,
  last_updated TIMESTAMPTZ NOT NULL,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'archived')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Enable Row Level Security but allow all operations (for demo/admin app)
ALTER TABLE showtimes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow all operations" ON showtimes
  FOR ALL
  USING (true)
  WITH CHECK (true);

-- Index for common queries
CREATE INDEX idx_showtimes_status ON showtimes (status);
CREATE INDEX idx_showtimes_start_time ON showtimes (start_time);
