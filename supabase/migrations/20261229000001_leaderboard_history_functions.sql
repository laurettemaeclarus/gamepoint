-- Function to capture current top-N leaderboard into history table
-- Uses PL/pgSQL language since it needs INSERT + procedural logic
CREATE OR REPLACE FUNCTION capture_leaderboard_history(limit_n INT DEFAULT 5)
RETURNS VOID
LANGUAGE plpgsql
AS $$
BEGIN
  INSERT INTO leaderboard_histories (rank, name, total_minutes)
  SELECT r.rank, r.name, r.total_minutes
  FROM (
    SELECT s.user_name AS name, SUM(s.minutes)::BIGINT AS total_minutes,
           ROW_NUMBER() OVER (ORDER BY SUM(s.minutes) DESC) AS rank
    FROM sessions s
    WHERE lower(trim(s.user_name)) NOT IN ('test', 'test2', 'test3', 'test4', 'test5')
    GROUP BY s.user_name
    ORDER BY SUM(s.minutes) DESC
    LIMIT limit_n
  ) r;
END;
$$;

-- Function to get previous top 5 leaderboard history (latest captured batch, ordered by rank)
CREATE OR REPLACE FUNCTION get_previous_leaderboard_history()
RETURNS TABLE (rank INTEGER, name TEXT, total_minutes BIGINT, captured_at TIMESTAMPTZ)
LANGUAGE sql STABLE
AS $$
SELECT lh.rank, lh.name, lh.total_minutes, lh.captured_at
FROM leaderboard_histories lh
WHERE lh.captured_at = (SELECT MAX(captured_at) FROM leaderboard_histories)
ORDER BY lh.rank ASC
LIMIT 5;
$$;

-- Function to reset the leaderboard (clears session minutes)
CREATE OR REPLACE FUNCTION reset_leaderboard()
RETURNS VOID
LANGUAGE plpgsql
AS $$
BEGIN
  UPDATE sessions
  SET minutes = 0
  WHERE minutes > 0;
END;
$$;