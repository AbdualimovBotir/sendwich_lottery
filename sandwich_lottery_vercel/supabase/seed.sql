-- Default sovgalar (schema.sql dan keyin ishlaing)
INSERT INTO prizes (name, prize_type, probability_weight, stock_limit, redemption_code, description)
VALUES
  ('Yutmadingiz',       'lose',    60, NULL, '',        'Keyingi safar omad!'),
  ('10%% chegirma',      'small',   25, NULL, 'DISC10',  'Keyingi xaridda 10%% chegirma'),
  ('Bepul ichimlik',    'medium',  10,  500, 'DRINK500','Istalgan ichimlik'),
  ('Bepul sandwich',    'big',      4,  100, 'SAND100', '1 ta sandwich sovga'),
  ('50 000 som sovga',  'jackpot',  1,   10, 'JACK50K', 'Karta yoki naqd pul');
