CREATE TABLE IF NOT EXISTS campaigns (
  id UUID PRIMARY KEY,
  title TEXT NOT NULL CHECK (char_length(title) BETWEEN 3 AND 140),
  event_date DATE,
  start_time TIME,
  location_general TEXT NOT NULL DEFAULT 'Tapachula, Chiapas' CHECK (char_length(location_general) <= 180),
  capacity_note TEXT NOT NULL DEFAULT '' CHECK (char_length(capacity_note) <= 180),
  kind TEXT NOT NULL DEFAULT 'Actividad comunitaria',
  status TEXT NOT NULL DEFAULT 'Borrador' CHECK (status IN ('Borrador','Publicada','Cancelada')),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (status <> 'Publicada' OR event_date IS NOT NULL)
);
CREATE INDEX IF NOT EXISTS campaigns_public_date_idx ON campaigns(event_date) WHERE status = 'Publicada';

CREATE TABLE IF NOT EXISTS community_accounts (
  id UUID PRIMARY KEY,
  full_name TEXT NOT NULL CHECK (char_length(full_name) BETWEEN 3 AND 120),
  birth_date DATE NOT NULL,
  phone TEXT NOT NULL CHECK (char_length(phone) BETWEEN 8 AND 24),
  email TEXT NOT NULL UNIQUE CHECK (char_length(email) <= 254),
  password_hash TEXT NOT NULL,
  privacy_consent_at TIMESTAMPTZ NOT NULL,
  email_verified_at TIMESTAMPTZ,
  verification_token_hash TEXT,
  verification_expires_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
