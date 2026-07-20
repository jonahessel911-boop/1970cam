-- 1970cam — seed data (prototype)
-- password_hash / pairing_code_hash zijn PLACEHOLDERS (argon2id in productie).
-- Zelfde mock-foto URLs voor alle accounts (picsum 1970cam21–26).

BEGIN;

-- Users
INSERT INTO users (id, email, password_hash, display_name, bio, avatar_url) VALUES
  ('11111111-1111-1111-1111-111111111111', 'fay@example.com',
   '$argon2id$v=19$m=65536,t=3,p=4$PLACEHOLDER$fay-account',
   'Fay', 'Analog vibes, digitale rollen. Utrecht & onderweg.', NULL),
  ('22222222-2222-2222-2222-222222222222', 'mila@example.com',
   '$argon2id$v=19$m=65536,t=3,p=4$PLACEHOLDER$mila-account',
   'Mila', 'Straatlicht & ochtendkoffie.',
   'https://picsum.photos/seed/1970avatar1/200/200'),
  ('33333333-3333-3333-3333-333333333333', 'noah@example.com',
   '$argon2id$v=19$m=65536,t=3,p=4$PLACEHOLDER$noah-account',
   'Noah', 'Zuidlicht. Weinig filters, veel film.',
   'https://picsum.photos/seed/1970avatar2/200/200')
ON CONFLICT (id) DO UPDATE SET
  display_name = EXCLUDED.display_name,
  bio = EXCLUDED.bio,
  avatar_url = EXCLUDED.avatar_url;

INSERT INTO user_settings (user_id, notifications_enabled) VALUES
  ('11111111-1111-1111-1111-111111111111', true),
  ('22222222-2222-2222-2222-222222222222', true),
  ('33333333-3333-3333-3333-333333333333', true)
ON CONFLICT (user_id) DO NOTHING;

-- Cameras
INSERT INTO cameras (
  id, user_id, serial_number, label, pairing_code_hash,
  activated_at, battery_percent, storage_used_gb, storage_total_gb, is_online
) VALUES
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
   '11111111-1111-1111-1111-111111111111',
   '0047', '1970cam nº 0047',
   '$argon2id$v=19$m=65536,t=3,p=4$PLACEHOLDER$1970-0047-0047',
   '2025-11-12T10:00:00Z', 78, 42, 128, true),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb',
   '22222222-2222-2222-2222-222222222222',
   '0012', '1970cam nº 0012',
   '$argon2id$v=19$m=65536,t=3,p=4$PLACEHOLDER$1970-0012-0012',
   '2025-08-03T10:00:00Z', 62, 28, 128, true)
ON CONFLICT (id) DO NOTHING;

-- Wifi: geen mock SSIDs — pas toevoegen na echte lokale koppeling.

INSERT INTO connections (user_id, provider, external_username, is_active) VALUES
  ('11111111-1111-1111-1111-111111111111', 'instagram', 'fay.film', false),
  ('11111111-1111-1111-1111-111111111111', 'vsco', 'fay1970', false)
ON CONFLICT (user_id, provider) DO NOTHING;

INSERT INTO follows (follower_id, following_id) VALUES
  ('11111111-1111-1111-1111-111111111111', '22222222-2222-2222-2222-222222222222'),
  ('22222222-2222-2222-2222-222222222222', '11111111-1111-1111-1111-111111111111'),
  ('33333333-3333-3333-3333-333333333333', '11111111-1111-1111-1111-111111111111')
ON CONFLICT DO NOTHING;

-- Zelfde 6 mock-foto's (eigenaar wisselt, URLs gelijk)
INSERT INTO photos (id, owner_id, camera_id, storage_url, date_stamp, location_label, taken_at) VALUES
  ('a1000001-0001-4001-8001-000000000001', '22222222-2222-2222-2222-222222222222', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb',
   'https://picsum.photos/seed/1970cam21/800/1000', '03 05 ''26', 'Amsterdam · Jordaan', '2026-05-03T09:00:00Z'),
  ('a1000001-0001-4001-8001-000000000002', '33333333-3333-3333-3333-333333333333', NULL,
   'https://picsum.photos/seed/1970cam22/800/1000', '18 04 ''26', 'Marbella · Puerto Banús', '2026-04-18T16:00:00Z'),
  ('a1000001-0001-4001-8001-000000000003', '11111111-1111-1111-1111-111111111111', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
   'https://picsum.photos/seed/1970cam23/800/1000', '22 03 ''26', 'Lissabon · Alfama', '2026-03-22T11:00:00Z'),
  ('a1000001-0001-4001-8001-000000000004', '22222222-2222-2222-2222-222222222222', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb',
   'https://picsum.photos/seed/1970cam24/800/1000', '11 02 ''26', 'Barcelona · El Born', '2026-02-11T14:00:00Z'),
  ('a1000001-0001-4001-8001-000000000005', '11111111-1111-1111-1111-111111111111', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
   'https://picsum.photos/seed/1970cam25/800/1000', '28 01 ''26', 'Utrecht · Adriaanstraat', '2026-01-28T19:30:00Z'),
  ('a1000001-0001-4001-8001-000000000006', '33333333-3333-3333-3333-333333333333', NULL,
   'https://picsum.photos/seed/1970cam26/800/1000', '09 01 ''26', 'Amsterdam · Vondelpark', '2026-01-09T10:00:00Z')
ON CONFLICT (id) DO UPDATE SET storage_url = EXCLUDED.storage_url;

INSERT INTO posts (id, author_id, photo_id, caption, location) VALUES
  ('b1000001-0001-4001-8001-000000000001', '22222222-2222-2222-2222-222222222222', 'a1000001-0001-4001-8001-000000000001', '', 'Amsterdam · Jordaan'),
  ('b1000001-0001-4001-8001-000000000002', '33333333-3333-3333-3333-333333333333', 'a1000001-0001-4001-8001-000000000002', '', 'Marbella · Puerto Banús'),
  ('b1000001-0001-4001-8001-000000000003', '11111111-1111-1111-1111-111111111111', 'a1000001-0001-4001-8001-000000000003', '', 'Lissabon · Alfama'),
  ('b1000001-0001-4001-8001-000000000004', '22222222-2222-2222-2222-222222222222', 'a1000001-0001-4001-8001-000000000004', '', 'Barcelona · El Born'),
  ('b1000001-0001-4001-8001-000000000005', '11111111-1111-1111-1111-111111111111', 'a1000001-0001-4001-8001-000000000005', '', 'Utrecht · Adriaanstraat'),
  ('b1000001-0001-4001-8001-000000000006', '33333333-3333-3333-3333-333333333333', 'a1000001-0001-4001-8001-000000000006', '', 'Amsterdam · Vondelpark')
ON CONFLICT (id) DO NOTHING;

INSERT INTO post_likes (post_id, user_id) VALUES
  ('b1000001-0001-4001-8001-000000000001', '11111111-1111-1111-1111-111111111111'),
  ('b1000001-0001-4001-8001-000000000003', '22222222-2222-2222-2222-222222222222')
ON CONFLICT DO NOTHING;

INSERT INTO post_comments (post_id, author_id, body) VALUES
  ('b1000001-0001-4001-8001-000000000001', '33333333-3333-3333-3333-333333333333', 'Die kleuren… pure film.'),
  ('b1000001-0001-4001-8001-000000000005', '22222222-2222-2222-2222-222222222222', 'Shot on 1970cam');

INSERT INTO post_views (post_id, user_id) VALUES
  ('b1000001-0001-4001-8001-000000000001', '11111111-1111-1111-1111-111111111111'),
  ('b1000001-0001-4001-8001-000000000001', '33333333-3333-3333-3333-333333333333'),
  ('b1000001-0001-4001-8001-000000000005', '22222222-2222-2222-2222-222222222222')
ON CONFLICT DO NOTHING;

INSERT INTO collections (id, owner_id, title, created_at) VALUES
  ('c1000001-0001-4001-8001-000000000001', '11111111-1111-1111-1111-111111111111',
   'Date dinner Adriaanstraat', '2026-01-28T22:00:00Z'),
  ('c1000001-0001-4001-8001-000000000002', '11111111-1111-1111-1111-111111111111',
   'Marbella ''26', '2026-04-18T20:00:00Z')
ON CONFLICT (id) DO NOTHING;

INSERT INTO collection_photos (collection_id, photo_id, position) VALUES
  ('c1000001-0001-4001-8001-000000000001', 'a1000001-0001-4001-8001-000000000005', 0),
  ('c1000001-0001-4001-8001-000000000001', 'a1000001-0001-4001-8001-000000000001', 1),
  ('c1000001-0001-4001-8001-000000000001', 'a1000001-0001-4001-8001-000000000006', 2),
  ('c1000001-0001-4001-8001-000000000002', 'a1000001-0001-4001-8001-000000000002', 0),
  ('c1000001-0001-4001-8001-000000000002', 'a1000001-0001-4001-8001-000000000003', 1),
  ('c1000001-0001-4001-8001-000000000002', 'a1000001-0001-4001-8001-000000000004', 2)
ON CONFLICT DO NOTHING;

COMMIT;
