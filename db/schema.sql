-- 1970cam — PostgreSQL schema
-- Wifi-wachtwoorden worden ALTIJD als hash opgeslagen (argon2id / bcrypt).
-- Nooit plaintext wifi-wachtwoorden of camera-secrets in de database.

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ---------------------------------------------------------------------------
-- Users
-- ---------------------------------------------------------------------------
CREATE TABLE users (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email           TEXT NOT NULL UNIQUE,
  password_hash   TEXT,                          -- account login (argon2id)
  display_name    TEXT NOT NULL,
  bio             TEXT NOT NULL DEFAULT '',
  avatar_url      TEXT,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX users_display_name_idx ON users (display_name);

-- ---------------------------------------------------------------------------
-- Cameras (hardware gekoppeld aan een account)
-- ---------------------------------------------------------------------------
CREATE TABLE cameras (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id           UUID NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  serial_number     TEXT NOT NULL UNIQUE,         -- e.g. 0047
  label             TEXT NOT NULL,                -- e.g. 1970cam nº 0047
  pairing_code_hash TEXT NOT NULL,               -- hash van 1970-XXXX-XXXX
  activated_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  battery_percent   SMALLINT NOT NULL DEFAULT 100 CHECK (battery_percent BETWEEN 0 AND 100),
  storage_used_gb   NUMERIC(8, 2) NOT NULL DEFAULT 0,
  storage_total_gb  NUMERIC(8, 2) NOT NULL DEFAULT 128,
  is_online         BOOLEAN NOT NULL DEFAULT false,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX cameras_user_id_idx ON cameras (user_id);

-- ---------------------------------------------------------------------------
-- Wifi-netwerken (opgeslagen per camera/user) — wachtwoord ALLEEN gehashed
-- ---------------------------------------------------------------------------
CREATE TABLE wifi_networks (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id             UUID NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  camera_id           UUID NOT NULL REFERENCES cameras (id) ON DELETE CASCADE,
  ssid                TEXT NOT NULL,
  password_hash       TEXT NOT NULL,             -- argon2id van wifi-wachtwoord
  password_algo       TEXT NOT NULL DEFAULT 'argon2id',
  is_active           BOOLEAN NOT NULL DEFAULT true,
  uploads_enabled     BOOLEAN NOT NULL DEFAULT true,
  last_connected_at   TIMESTAMPTZ,
  last_probe_at       TIMESTAMPTZ,               -- camera checkte laatst (~elke 10 min)
  sync_interval_min   INT NOT NULL DEFAULT 10,   -- hardware poll-interval
  provisioned_at      TIMESTAMPTZ,               -- credentials op camera gezet
  created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (camera_id, ssid)
);

CREATE INDEX wifi_networks_user_id_idx ON wifi_networks (user_id);
CREATE INDEX wifi_networks_camera_id_idx ON wifi_networks (camera_id);

-- Succes/fail signalen van camera (of CoreWLAN-sim) na echte wifi-join
CREATE TABLE wifi_link_events (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id         UUID NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  camera_id       UUID NOT NULL REFERENCES cameras (id) ON DELETE CASCADE,
  ssid            TEXT NOT NULL,
  status          TEXT NOT NULL CHECK (status IN ('pending', 'connected', 'failed')),
  source          TEXT NOT NULL DEFAULT 'camera',
  error_reason    TEXT,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  resolved_at     TIMESTAMPTZ
);

CREATE INDEX wifi_link_events_user_idx ON wifi_link_events (user_id, created_at DESC);

-- ---------------------------------------------------------------------------
-- Social / platform koppelingen (Instagram, VSCO, DispoCam, …)
-- ---------------------------------------------------------------------------
CREATE TYPE connection_provider AS ENUM (
  'instagram',
  'vsco',
  'dispocam',
  'facebook',
  'whatsapp'
);

CREATE TABLE connections (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id           UUID NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  provider          connection_provider NOT NULL,
  external_user_id  TEXT,
  external_username TEXT,
  access_token_enc  TEXT,                        -- encrypted at rest (app-layer)
  refresh_token_enc TEXT,
  scopes            TEXT[] NOT NULL DEFAULT '{}',
  is_active         BOOLEAN NOT NULL DEFAULT true,
  connected_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  revoked_at        TIMESTAMPTZ,
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, provider)
);

CREATE INDEX connections_user_id_idx ON connections (user_id);

-- ---------------------------------------------------------------------------
-- Follows (social graph)
-- ---------------------------------------------------------------------------
CREATE TABLE follows (
  follower_id  UUID NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  following_id UUID NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (follower_id, following_id),
  CHECK (follower_id <> following_id)
);

CREATE INDEX follows_following_id_idx ON follows (following_id);

-- ---------------------------------------------------------------------------
-- Photos (media assets)
-- ---------------------------------------------------------------------------
CREATE TABLE photos (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id      UUID NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  camera_id     UUID REFERENCES cameras (id) ON DELETE SET NULL,
  storage_url   TEXT NOT NULL,
  thumb_url     TEXT,
  width         INT,
  height        INT,
  taken_at      TIMESTAMPTZ,
  date_stamp    TEXT,                            -- e.g. 04 06 '26
  location_label TEXT,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX photos_owner_id_idx ON photos (owner_id);
CREATE INDEX photos_camera_id_idx ON photos (camera_id);
CREATE INDEX photos_taken_at_idx ON photos (taken_at DESC);

-- Camera pusht foto's via gekoppeld wifi naar de server
CREATE TABLE camera_uploads (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  camera_id       UUID NOT NULL REFERENCES cameras (id) ON DELETE CASCADE,
  user_id         UUID NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  wifi_network_id UUID REFERENCES wifi_networks (id) ON DELETE SET NULL,
  photo_id        UUID NOT NULL REFERENCES photos (id) ON DELETE CASCADE,
  ssid_used       TEXT NOT NULL,
  uploaded_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX camera_uploads_user_id_idx ON camera_uploads (user_id);
CREATE INDEX camera_uploads_camera_id_idx ON camera_uploads (camera_id);

-- ---------------------------------------------------------------------------
-- Rolls (camera film rolls synced to account)
-- ---------------------------------------------------------------------------
CREATE TABLE rolls (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  camera_id   UUID NOT NULL REFERENCES cameras (id) ON DELETE CASCADE,
  title       TEXT NOT NULL DEFAULT 'Jouw rol',
  started_at  TIMESTAMPTZ NOT NULL,
  ended_at    TIMESTAMPTZ NOT NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE roll_photos (
  roll_id   UUID NOT NULL REFERENCES rolls (id) ON DELETE CASCADE,
  photo_id  UUID NOT NULL REFERENCES photos (id) ON DELETE CASCADE,
  position  INT NOT NULL DEFAULT 0,
  PRIMARY KEY (roll_id, photo_id)
);

-- ---------------------------------------------------------------------------
-- Posts
-- ---------------------------------------------------------------------------
CREATE TABLE posts (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  author_id    UUID NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  photo_id     UUID NOT NULL REFERENCES photos (id) ON DELETE RESTRICT,
  caption      TEXT NOT NULL DEFAULT '',
  location     TEXT NOT NULL DEFAULT '',
  shared_via   connection_provider,              -- NULL = 1970cam feed only
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX posts_author_id_idx ON posts (author_id);
CREATE INDEX posts_created_at_idx ON posts (created_at DESC);

CREATE TABLE post_likes (
  post_id    UUID NOT NULL REFERENCES posts (id) ON DELETE CASCADE,
  user_id    UUID NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (post_id, user_id)
);

CREATE TABLE post_comments (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id    UUID NOT NULL REFERENCES posts (id) ON DELETE CASCADE,
  author_id  UUID NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  body       TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX post_comments_post_id_idx ON post_comments (post_id);

CREATE TABLE post_views (
  post_id    UUID NOT NULL REFERENCES posts (id) ON DELETE CASCADE,
  user_id    UUID NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  viewed_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (post_id, user_id)
);

-- ---------------------------------------------------------------------------
-- Collections
-- ---------------------------------------------------------------------------
CREATE TABLE collections (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id    UUID NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  title       TEXT NOT NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX collections_owner_id_idx ON collections (owner_id);

CREATE TABLE collection_photos (
  collection_id UUID NOT NULL REFERENCES collections (id) ON DELETE CASCADE,
  photo_id      UUID NOT NULL REFERENCES photos (id) ON DELETE CASCADE,
  position      INT NOT NULL DEFAULT 0,
  added_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (collection_id, photo_id)
);

-- ---------------------------------------------------------------------------
-- User settings / notificaties
-- ---------------------------------------------------------------------------
CREATE TABLE user_settings (
  user_id              UUID PRIMARY KEY REFERENCES users (id) ON DELETE CASCADE,
  notifications_enabled BOOLEAN NOT NULL DEFAULT true,
  locale               TEXT NOT NULL DEFAULT 'nl-NL',
  updated_at           TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ---------------------------------------------------------------------------
-- Helpers: updated_at trigger
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER users_updated_at
  BEFORE UPDATE ON users
  FOR EACH ROW EXECUTE PROCEDURE set_updated_at();

CREATE TRIGGER cameras_updated_at
  BEFORE UPDATE ON cameras
  FOR EACH ROW EXECUTE PROCEDURE set_updated_at();

CREATE TRIGGER wifi_networks_updated_at
  BEFORE UPDATE ON wifi_networks
  FOR EACH ROW EXECUTE PROCEDURE set_updated_at();

CREATE TRIGGER connections_updated_at
  BEFORE UPDATE ON connections
  FOR EACH ROW EXECUTE PROCEDURE set_updated_at();

CREATE TRIGGER posts_updated_at
  BEFORE UPDATE ON posts
  FOR EACH ROW EXECUTE PROCEDURE set_updated_at();

CREATE TRIGGER collections_updated_at
  BEFORE UPDATE ON collections
  FOR EACH ROW EXECUTE PROCEDURE set_updated_at();

CREATE TRIGGER user_settings_updated_at
  BEFORE UPDATE ON user_settings
  FOR EACH ROW EXECUTE PROCEDURE set_updated_at();
