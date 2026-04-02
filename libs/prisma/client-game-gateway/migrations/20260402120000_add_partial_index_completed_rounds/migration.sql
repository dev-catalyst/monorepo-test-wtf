-- CreateIndex
CREATE INDEX idx_game_rounds_completed_time
  ON game_rounds (created_at)
  INCLUDE (event_type, risk_level, bet_amount, win_amount)
  WHERE status = 'COMPLETED';
