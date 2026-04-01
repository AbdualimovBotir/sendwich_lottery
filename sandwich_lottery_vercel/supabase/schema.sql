-- ══════════════════════════════════════════════════════
-- SANDWICH LOTTERY — Supabase Schema
-- Supabase SQL Editor ga bu faylni to'liq nusxalang
-- ══════════════════════════════════════════════════════

CREATE TABLE IF NOT EXISTS telegram_users (
  id          BIGSERIAL PRIMARY KEY,
  telegram_id BIGINT UNIQUE NOT NULL,
  full_name   TEXT    DEFAULT '',
  username    TEXT,
  language    VARCHAR(8) DEFAULT 'uz',
  is_banned   BOOLEAN DEFAULT false,
  ban_reason  TEXT    DEFAULT '',
  ban_until   TIMESTAMPTZ,
  created_at  TIMESTAMPTZ DEFAULT NOW(),
  last_seen   TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_users_telegram ON telegram_users(telegram_id);

CREATE TABLE IF NOT EXISTS ticket_batches (
  id          BIGSERIAL PRIMARY KEY,
  name        TEXT NOT NULL,
  description TEXT DEFAULT '',
  total_codes INT  DEFAULT 0,
  created_at  TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS qr_tokens (
  id         BIGSERIAL PRIMARY KEY,
  code       VARCHAR(16) UNIQUE NOT NULL,
  batch_id   BIGINT REFERENCES ticket_batches(id) ON DELETE CASCADE,
  status     VARCHAR(16) DEFAULT 'active'
               CHECK (status IN ('active','blocked','expired')),
  is_used    BOOLEAN     DEFAULT false NOT NULL,
  used_by    BIGINT      REFERENCES telegram_users(id),
  used_at    TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_qr_code    ON qr_tokens(code);
CREATE INDEX IF NOT EXISTS idx_qr_batch   ON qr_tokens(batch_id, is_used);

CREATE TABLE IF NOT EXISTS prizes (
  id                 BIGSERIAL PRIMARY KEY,
  name               TEXT    NOT NULL,
  prize_type         VARCHAR(16) NOT NULL
                       CHECK (prize_type IN ('lose','small','medium','big','jackpot')),
  description        TEXT    DEFAULT '',
  probability_weight FLOAT   DEFAULT 1.0 NOT NULL,
  stock_limit        INT,
  redeemed_count     INT     DEFAULT 0,
  redemption_code    TEXT    DEFAULT '',
  is_active          BOOLEAN DEFAULT true
);

CREATE TABLE IF NOT EXISTS plays (
  id           BIGSERIAL PRIMARY KEY,
  user_id      BIGINT REFERENCES telegram_users(id),
  qr_token_id  BIGINT REFERENCES qr_tokens(id) UNIQUE,
  prize_id     BIGINT REFERENCES prizes(id),
  ip_address   TEXT,
  created_at   TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_plays_user ON plays(user_id, created_at);
CREATE INDEX IF NOT EXISTS idx_plays_date ON plays(created_at);

CREATE TABLE IF NOT EXISTS audit_logs (
  id          BIGSERIAL PRIMARY KEY,
  action_type VARCHAR(32) NOT NULL,
  telegram_id BIGINT,
  qr_code     VARCHAR(16),
  ip_address  TEXT,
  metadata    JSONB DEFAULT '{}',
  created_at  TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_audit_action ON audit_logs(action_type, created_at);
CREATE INDEX IF NOT EXISTS idx_audit_tg     ON audit_logs(telegram_id);

CREATE OR REPLACE FUNCTION redeem_qr(
  p_code        TEXT,
  p_telegram_id BIGINT,
  p_full_name   TEXT DEFAULT '',
  p_username    TEXT DEFAULT NULL,
  p_ip          TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_token_id   BIGINT;
  v_is_used    BOOLEAN;
  v_status     TEXT;
  v_user_id    BIGINT;
  v_is_banned  BOOLEAN := false;
  v_ban_until  TIMESTAMPTZ;
  v_prize_id   BIGINT;
  v_pname      TEXT;
  v_ptype      TEXT;
  v_pdesc      TEXT;
  v_pcode      TEXT;
  v_plimit     INT;
  v_predeemed  INT;
BEGIN
  BEGIN
    SELECT id, is_used, status
      INTO v_token_id, v_is_used, v_status
      FROM qr_tokens
     WHERE code = UPPER(p_code)
       FOR UPDATE NOWAIT;
  EXCEPTION
    WHEN lock_not_available THEN
      RETURN '{"success":false,"error":"RATE_LIMITED"}'::JSONB;
    WHEN NO_DATA_FOUND THEN
      RETURN '{"success":false,"error":"NOT_FOUND"}'::JSONB;
  END;

  IF v_token_id IS NULL THEN
    RETURN '{"success":false,"error":"NOT_FOUND"}'::JSONB;
  END IF;

  IF v_is_used THEN
    INSERT INTO audit_logs(action_type,telegram_id,qr_code,ip_address,metadata)
    VALUES('ALREADY_USED',p_telegram_id,p_code,p_ip,
           jsonb_build_object('attempt_by',p_telegram_id));
    RETURN '{"success":false,"error":"ALREADY_USED"}'::JSONB;
  END IF;

  IF v_status = 'blocked' THEN
    RETURN '{"success":false,"error":"BLOCKED"}'::JSONB;
  END IF;
  IF v_status = 'expired' THEN
    RETURN '{"success":false,"error":"EXPIRED"}'::JSONB;
  END IF;

  INSERT INTO telegram_users(telegram_id, full_name, username, last_seen)
  VALUES (p_telegram_id, p_full_name, p_username, NOW())
  ON CONFLICT (telegram_id) DO UPDATE
    SET full_name = EXCLUDED.full_name,
        username  = EXCLUDED.username,
        last_seen = NOW()
  RETURNING id, is_banned, ban_until
  INTO v_user_id, v_is_banned, v_ban_until;

  IF v_is_banned AND (v_ban_until IS NULL OR v_ban_until > NOW()) THEN
    INSERT INTO audit_logs(action_type,telegram_id,qr_code,ip_address)
    VALUES('BANNED_USER',p_telegram_id,p_code,p_ip);
    RETURN '{"success":false,"error":"BANNED"}'::JSONB;
  END IF;

  SELECT id, name, prize_type, description, redemption_code, stock_limit, redeemed_count
    INTO v_prize_id, v_pname, v_ptype, v_pdesc, v_pcode, v_plimit, v_predeemed
    FROM prizes
   WHERE is_active = true
     AND (stock_limit IS NULL OR redeemed_count < stock_limit)
   ORDER BY random() * probability_weight DESC
   LIMIT 1
     FOR UPDATE;

  IF v_prize_id IS NULL THEN
    SELECT id, name, prize_type, description, redemption_code
      INTO v_prize_id, v_pname, v_ptype, v_pdesc, v_pcode
      FROM prizes WHERE prize_type = 'lose' LIMIT 1;
  END IF;

  UPDATE qr_tokens
     SET is_used = true,
         used_by = v_user_id,
         used_at = NOW()
   WHERE id = v_token_id;

  UPDATE prizes
     SET redeemed_count = redeemed_count + 1
   WHERE id = v_prize_id;

  UPDATE prizes
     SET is_active = false
   WHERE id = v_prize_id
     AND stock_limit IS NOT NULL
     AND redeemed_count >= stock_limit;

  INSERT INTO plays(user_id, qr_token_id, prize_id, ip_address)
  VALUES(v_user_id, v_token_id, v_prize_id, p_ip);

  INSERT INTO audit_logs(action_type,telegram_id,qr_code,ip_address,metadata)
  VALUES(
    CASE WHEN v_ptype='lose' THEN 'PRIZE_LOSE' ELSE 'PRIZE_WIN' END,
    p_telegram_id, p_code, p_ip,
    jsonb_build_object('prize',v_pname,'type',v_ptype)
  );

  RETURN jsonb_build_object(
    'success', true,
    'prize', jsonb_build_object(
      'name',            v_pname,
      'type',            v_ptype,
      'description',     COALESCE(v_pdesc,''),
      'redemption_code', COALESCE(v_pcode,'')
    )
  );
END;
$$;

GRANT EXECUTE ON FUNCTION redeem_qr TO authenticated, anon, service_role;
