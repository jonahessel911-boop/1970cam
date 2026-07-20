-- Wifi-koppelsignalen: alleen na echte netwerk-join (camera of CoreWLAN-sim)
-- Run in Supabase SQL editor ná schema.sql

CREATE TABLE IF NOT EXISTS wifi_link_events (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id         UUID NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  camera_id       UUID NOT NULL REFERENCES cameras (id) ON DELETE CASCADE,
  ssid            TEXT NOT NULL,
  status          TEXT NOT NULL CHECK (status IN ('pending', 'connected', 'failed')),
  source          TEXT NOT NULL DEFAULT 'camera',  -- corewlan | camera
  error_reason    TEXT,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  resolved_at     TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS wifi_link_events_user_idx
  ON wifi_link_events (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS wifi_link_events_ssid_idx
  ON wifi_link_events (camera_id, ssid, status);

ALTER TABLE wifi_link_events ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS proto_all ON wifi_link_events;
CREATE POLICY proto_all ON wifi_link_events
  FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);
GRANT ALL ON wifi_link_events TO anon, authenticated;
