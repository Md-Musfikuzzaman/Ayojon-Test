CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY, name TEXT NOT NULL, email TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL, role TEXT NOT NULL CHECK (role IN ('attendee','organizer')),
  phone TEXT NOT NULL DEFAULT '', bio TEXT NOT NULL DEFAULT '', "avatarUrl" TEXT NOT NULL DEFAULT ''
);
CREATE TABLE IF NOT EXISTS sessions (
  token_hash TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at TIMESTAMPTZ NOT NULL DEFAULT now() + interval '7 days'
);
CREATE TABLE IF NOT EXISTS events (
  id TEXT PRIMARY KEY, title TEXT NOT NULL, category TEXT NOT NULL CHECK (category IN ('Workshop','Seminar','Sports','Concert','Community')),
  banner TEXT NOT NULL, description TEXT NOT NULL,
  "organizerId" TEXT NOT NULL REFERENCES users(id), "organizerName" TEXT NOT NULL,
  date TEXT NOT NULL, time TEXT NOT NULL, venue TEXT NOT NULL, location TEXT NOT NULL,
  "seatLimit" INTEGER NOT NULL CHECK ("seatLimit" > 0),
  status TEXT NOT NULL CHECK (status IN ('draft','published','closed'))
);
CREATE TABLE IF NOT EXISTS bookings (
  id TEXT PRIMARY KEY, "eventId" TEXT NOT NULL REFERENCES events(id),
  "userId" TEXT NOT NULL REFERENCES users(id),
  "attendeeName" TEXT NOT NULL, "attendeeEmail" TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('booked','cancelled')),
  "bookedAt" TIMESTAMPTZ NOT NULL DEFAULT now(), "checkedInAt" TIMESTAMPTZ
);
CREATE UNIQUE INDEX IF NOT EXISTS one_active_booking ON bookings ("eventId","userId") WHERE status='booked';
CREATE TABLE IF NOT EXISTS saved_events (
  "userId" TEXT NOT NULL REFERENCES users(id), "eventId" TEXT NOT NULL REFERENCES events(id),
  PRIMARY KEY ("userId","eventId")
);
CREATE TABLE IF NOT EXISTS checkin_history (
  id BIGSERIAL PRIMARY KEY, ticket_id TEXT NOT NULL REFERENCES bookings(id),
  organizer_id TEXT NOT NULL REFERENCES users(id), action TEXT NOT NULL CHECK (action IN ('check_in','undo')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS waitlist (
  event_id TEXT NOT NULL REFERENCES events(id), user_id TEXT NOT NULL REFERENCES users(id),
  joined_at TIMESTAMPTZ NOT NULL DEFAULT now(), PRIMARY KEY(event_id,user_id)
);
CREATE TABLE IF NOT EXISTS reviews (
  event_id TEXT NOT NULL REFERENCES events(id), user_id TEXT NOT NULL REFERENCES users(id),
  rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5), comment TEXT NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(), PRIMARY KEY(event_id,user_id)
);
CREATE TABLE IF NOT EXISTS announcements (
  id BIGSERIAL PRIMARY KEY, event_id TEXT NOT NULL REFERENCES events(id),
  message TEXT NOT NULL, created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS attendee_notes (
  ticket_id TEXT PRIMARY KEY REFERENCES bookings(id), note TEXT NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Safe migrations: existing Neon data is preserved.
CREATE TABLE IF NOT EXISTS media (
  id TEXT PRIMARY KEY, owner_id TEXT NOT NULL REFERENCES users(id),
  image BYTEA NOT NULL
);
ALTER TABLE events ADD COLUMN IF NOT EXISTS latitude DOUBLE PRECISION;
ALTER TABLE events ADD COLUMN IF NOT EXISTS longitude DOUBLE PRECISION;
