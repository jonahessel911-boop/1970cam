-- 1970cam — interaction RPCs (likes, views, comments, follows, profile)
-- Run in Supabase SQL editor after schema.sql (+ ideally rls.sql).
-- Prototype: p_user_id is passed explicitly (later: auth.uid()).

-- ---------------------------------------------------------------------------
-- Toggle like
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION toggle_post_like(p_post_id UUID, p_user_id UUID)
RETURNS TABLE (liked BOOLEAN, like_count BIGINT)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_liked BOOLEAN;
BEGIN
  IF EXISTS (
    SELECT 1 FROM post_likes WHERE post_id = p_post_id AND user_id = p_user_id
  ) THEN
    DELETE FROM post_likes WHERE post_id = p_post_id AND user_id = p_user_id;
    v_liked := false;
  ELSE
    INSERT INTO post_likes (post_id, user_id) VALUES (p_post_id, p_user_id)
    ON CONFLICT DO NOTHING;
    v_liked := true;
  END IF;

  RETURN QUERY
  SELECT v_liked, COUNT(*)::BIGINT
  FROM post_likes
  WHERE post_id = p_post_id;
END;
$$;

-- ---------------------------------------------------------------------------
-- Record view (idempotent per user/post)
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION record_post_view(p_post_id UUID, p_user_id UUID)
RETURNS TABLE (view_count BIGINT)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO post_views (post_id, user_id, viewed_at)
  VALUES (p_post_id, p_user_id, now())
  ON CONFLICT (post_id, user_id)
  DO UPDATE SET viewed_at = now();

  RETURN QUERY
  SELECT COUNT(*)::BIGINT FROM post_views WHERE post_id = p_post_id;
END;
$$;

-- ---------------------------------------------------------------------------
-- Add comment
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION add_post_comment(
  p_post_id UUID,
  p_user_id UUID,
  p_body TEXT
)
RETURNS post_comments
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_row post_comments;
BEGIN
  IF length(trim(p_body)) = 0 THEN
    RAISE EXCEPTION 'Comment body required';
  END IF;

  INSERT INTO post_comments (post_id, author_id, body)
  VALUES (p_post_id, p_user_id, trim(p_body))
  RETURNING * INTO v_row;

  RETURN v_row;
END;
$$;

-- ---------------------------------------------------------------------------
-- Follow / unfollow
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION follow_user(p_follower_id UUID, p_following_id UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF p_follower_id = p_following_id THEN
    RAISE EXCEPTION 'Cannot follow yourself';
  END IF;
  INSERT INTO follows (follower_id, following_id)
  VALUES (p_follower_id, p_following_id)
  ON CONFLICT DO NOTHING;
END;
$$;

CREATE OR REPLACE FUNCTION unfollow_user(p_follower_id UUID, p_following_id UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  DELETE FROM follows
  WHERE follower_id = p_follower_id AND following_id = p_following_id;
END;
$$;

-- ---------------------------------------------------------------------------
-- Profile update
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION update_profile(
  p_user_id UUID,
  p_display_name TEXT DEFAULT NULL,
  p_bio TEXT DEFAULT NULL,
  p_avatar_url TEXT DEFAULT NULL
)
RETURNS users
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_row users;
BEGIN
  UPDATE users SET
    display_name = COALESCE(p_display_name, display_name),
    bio = COALESCE(p_bio, bio),
    avatar_url = CASE
      WHEN p_avatar_url IS NULL AND p_display_name IS NULL AND p_bio IS NULL THEN avatar_url
      WHEN p_avatar_url IS NOT NULL THEN p_avatar_url
      ELSE avatar_url
    END,
    updated_at = now()
  WHERE id = p_user_id
  RETURNING * INTO v_row;

  IF v_row.id IS NULL THEN
    RAISE EXCEPTION 'User not found';
  END IF;
  RETURN v_row;
END;
$$;

-- ---------------------------------------------------------------------------
-- Settings
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION update_user_settings(
  p_user_id UUID,
  p_notifications_enabled BOOLEAN DEFAULT NULL,
  p_locale TEXT DEFAULT NULL
)
RETURNS user_settings
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_row user_settings;
BEGIN
  INSERT INTO user_settings (user_id, notifications_enabled, locale)
  VALUES (
    p_user_id,
    COALESCE(p_notifications_enabled, true),
    COALESCE(p_locale, 'nl-NL')
  )
  ON CONFLICT (user_id) DO UPDATE SET
    notifications_enabled = COALESCE(p_notifications_enabled, user_settings.notifications_enabled),
    locale = COALESCE(p_locale, user_settings.locale),
    updated_at = now()
  RETURNING * INTO v_row;

  RETURN v_row;
END;
$$;

-- ---------------------------------------------------------------------------
-- Social connection (Instagram / VSCO / …)
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION upsert_connection(
  p_user_id UUID,
  p_provider connection_provider,
  p_external_username TEXT DEFAULT NULL,
  p_is_active BOOLEAN DEFAULT true
)
RETURNS connections
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_row connections;
BEGIN
  INSERT INTO connections (user_id, provider, external_username, is_active, connected_at, revoked_at)
  VALUES (
    p_user_id,
    p_provider,
    p_external_username,
    p_is_active,
    CASE WHEN p_is_active THEN now() ELSE NULL END,
    CASE WHEN p_is_active THEN NULL ELSE now() END
  )
  ON CONFLICT (user_id, provider) DO UPDATE SET
    external_username = COALESCE(EXCLUDED.external_username, connections.external_username),
    is_active = EXCLUDED.is_active,
    connected_at = CASE WHEN EXCLUDED.is_active THEN now() ELSE connections.connected_at END,
    revoked_at = CASE WHEN EXCLUDED.is_active THEN NULL ELSE now() END,
    updated_at = now()
  RETURNING * INTO v_row;

  RETURN v_row;
END;
$$;

-- ---------------------------------------------------------------------------
-- Create post from photo
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION create_post(
  p_author_id UUID,
  p_photo_id UUID,
  p_caption TEXT DEFAULT '',
  p_location TEXT DEFAULT '',
  p_shared_via connection_provider DEFAULT NULL
)
RETURNS posts
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_row posts;
BEGIN
  INSERT INTO posts (author_id, photo_id, caption, location, shared_via)
  VALUES (p_author_id, p_photo_id, COALESCE(p_caption, ''), COALESCE(p_location, ''), p_shared_via)
  RETURNING * INTO v_row;
  RETURN v_row;
END;
$$;

-- ---------------------------------------------------------------------------
-- Create collection + attach photos
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION create_collection(
  p_owner_id UUID,
  p_title TEXT,
  p_photo_ids UUID[] DEFAULT '{}'
)
RETURNS collections
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_row collections;
  v_i INT;
BEGIN
  IF length(trim(p_title)) = 0 THEN
    RAISE EXCEPTION 'Title required';
  END IF;

  INSERT INTO collections (owner_id, title)
  VALUES (p_owner_id, trim(p_title))
  RETURNING * INTO v_row;

  IF p_photo_ids IS NOT NULL THEN
    FOR v_i IN 1 .. coalesce(array_length(p_photo_ids, 1), 0) LOOP
      INSERT INTO collection_photos (collection_id, photo_id, position)
      VALUES (v_row.id, p_photo_ids[v_i], v_i - 1)
      ON CONFLICT DO NOTHING;
    END LOOP;
  END IF;

  RETURN v_row;
END;
$$;

-- ---------------------------------------------------------------------------
-- Profile bundle (for profile screens)
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION get_profile_bundle(p_user_id UUID)
RETURNS JSONB
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user users%ROWTYPE;
  v_camera cameras%ROWTYPE;
  v_followers BIGINT;
  v_following BIGINT;
BEGIN
  SELECT * INTO v_user FROM users WHERE id = p_user_id;
  IF v_user.id IS NULL THEN
    RETURN NULL;
  END IF;

  SELECT * INTO v_camera FROM cameras WHERE user_id = p_user_id LIMIT 1;
  SELECT COUNT(*) INTO v_followers FROM follows WHERE following_id = p_user_id;
  SELECT COUNT(*) INTO v_following FROM follows WHERE follower_id = p_user_id;

  RETURN jsonb_build_object(
    'user', to_jsonb(v_user),
    'camera', to_jsonb(v_camera),
    'followers', v_followers,
    'following', v_following,
    'post_count', (SELECT COUNT(*) FROM posts WHERE author_id = p_user_id),
    'collection_count', (SELECT COUNT(*) FROM collections WHERE owner_id = p_user_id),
    'settings', (SELECT to_jsonb(s) FROM user_settings s WHERE s.user_id = p_user_id),
    'connections', COALESCE((
      SELECT jsonb_agg(to_jsonb(c) ORDER BY c.provider)
      FROM connections c WHERE c.user_id = p_user_id
    ), '[]'::jsonb),
    'wifi_networks', COALESCE((
      SELECT jsonb_agg(to_jsonb(w) ORDER BY w.created_at DESC)
      FROM wifi_networks w WHERE w.user_id = p_user_id
    ), '[]'::jsonb)
  );
END;
$$;

-- Grants for prototype (anon + authenticated)
GRANT EXECUTE ON FUNCTION toggle_post_like(UUID, UUID) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION record_post_view(UUID, UUID) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION add_post_comment(UUID, UUID, TEXT) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION follow_user(UUID, UUID) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION unfollow_user(UUID, UUID) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION update_profile(UUID, TEXT, TEXT, TEXT) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION update_user_settings(UUID, BOOLEAN, TEXT) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION upsert_connection(UUID, connection_provider, TEXT, BOOLEAN) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION create_post(UUID, UUID, TEXT, TEXT, connection_provider) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION create_collection(UUID, TEXT, UUID[]) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION get_profile_bundle(UUID) TO anon, authenticated;
