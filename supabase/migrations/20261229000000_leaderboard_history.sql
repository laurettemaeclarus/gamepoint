-- Leaderboard history table: stores snapshots of the top 5 leaderboard before resets
CREATE TABLE IF NOT EXISTS leaderboard_histories (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  captured_at TIMESTAMPTZ DEFAULT now(),
  rank INTEGER NOT NULL,
  name TEXT NOT NULL,
  total_minutes BIGINT NOT NULL
);

-- Index for efficient historical queries
CREATE INDEX IF NOT EXISTS idx_leaderboard_histories_captured_at ON leaderboard_histories(captured_at DESC);
CREATE INDEX IF NOT EXISTS idx_leaderboard_histories_rank ON leaderboard_histories(rank);

-- Comment: This table stores previous top-5 leaderboard snapshots
-- so that after a ranking reset, players can still view what the
-- previous top ranks were and have motivation to grind again.