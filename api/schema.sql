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
