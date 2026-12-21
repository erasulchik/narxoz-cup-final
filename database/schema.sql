CREATE TABLE IF NOT EXISTS events (
  id SERIAL PRIMARY KEY,
  title VARCHAR(100) NOT NULL,
  category VARCHAR(20) NOT NULL CHECK (category IN ('study','food','music','social')),
  is_new_year BOOLEAN NOT NULL DEFAULT FALSE,
  event_date DATE NOT NULL,
  event_time TIME NOT NULL,
  place VARCHAR(60) NOT NULL,
  capacity INTEGER NOT NULL CHECK (capacity BETWEEN 1 AND 500),
  booked INTEGER NOT NULL DEFAULT 0 CHECK (booked BETWEEN 0 AND capacity),
  image VARCHAR(100) NOT NULL,
  description TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS messages (
  id SERIAL PRIMARY KEY,
  name VARCHAR(80) NOT NULL CHECK (length(trim(name)) >= 2),
  email VARCHAR(120) NOT NULL,
  topic VARCHAR(30) NOT NULL CHECK (topic IN ('Question','Group booking','Menu idea','Feedback','Event booking')),
  guests INTEGER,
  message VARCHAR(300) NOT NULL CHECK (length(trim(message)) >= 10),
  event_id INTEGER REFERENCES events(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CHECK (
    (topic = 'Event booking' AND event_id IS NOT NULL AND guests IS NOT NULL AND guests BETWEEN 1 AND 10)
    OR (topic = 'Group booking' AND event_id IS NULL AND guests IS NOT NULL AND guests BETWEEN 2 AND 50)
    OR (topic IN ('Question','Menu idea','Feedback') AND event_id IS NULL AND guests IS NULL)
  )
);
