require("dotenv").config({ quiet: true });
const express = require("express");
const { Pool } = require("pg");
const { existsSync } = require("node:fs");
const path = require("node:path");
const pool = new Pool({ connectionTimeoutMillis: 4000 });
pool.on("error", (error) => console.error("PostgreSQL:", error.message));

const app = express();
app.disable("x-powered-by");
function admin(req, res, next) {
  res.set("Cache-Control", "no-store");
  if (!process.env.ADMIN_TOKEN || process.env.ADMIN_TOKEN === "choose-your-private-admin-key")
    return res.status(503).json({ error: "Admin access is disabled. Set ADMIN_TOKEN on the server." });
  if (req.get("authorization") !== "Bearer " + process.env.ADMIN_TOKEN)
    return res.status(401).json({ error: "Invalid admin key." });
  next();
}
app.use(express.json());
app.use(express.static("public"));

const CATEGORIES = ["study", "food", "music", "social"];
const TOPICS = ["Question", "Group booking", "Menu idea", "Feedback"];
const EVENT_COLUMNS = `id, title, category, to_char(event_date,'YYYY-MM-DD') AS date,
  to_char(event_time,'HH24:MI') AS time, place, capacity, booked, image, description, is_new_year`;
const text = (value) => (typeof value === "string" ? value.trim() : "");
const isEmail = (value) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value);
const isDate = (value) =>
  /^\d{4}-\d{2}-\d{2}$/.test(value) &&
  !value.startsWith("0000") &&
  !Number.isNaN(Date.parse(value)) &&
  new Date(value).toISOString().startsWith(value);
function integer(value) {
  return typeof value === "number" || (typeof value === "string" && /^\d+$/.test(value)) ? Number(value) : NaN;
}
const bad = (res, error) => res.status(400).json({ error });

app.get("/api/events", async (req, res) => {
  const result = await pool.query(`SELECT ${EVENT_COLUMNS} FROM events ORDER BY event_date, event_time`);
  res.json(result.rows);
});

app.post("/api/events", admin, async (req, res) => {
  const body = req.body || {};
  const [title, category, date, time, place, description] = [
    "title",
    "category",
    "date",
    "time",
    "place",
    "description",
  ].map((key) => text(body[key]));
  const capacity = integer(body.capacity);
  const newYear = body.newYear === undefined ? false : body.newYear;
  if (typeof newYear !== "boolean") return bad(res, "Invalid New Year flag");
  const image = text(body.image) || "img/hero.jpg";
  if (!title || title.length > 100) return bad(res, "Title is required (up to 100 characters)");
  if (!CATEGORIES.includes(category)) return bad(res, "Category is wrong");
  if (!isDate(date)) return bad(res, "Date is required");
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) return bad(res, "Time is required (HH:MM)");
  if (!place || place.length > 60) return bad(res, "Place is required (up to 60 characters)");
  if (!Number.isInteger(capacity) || capacity < 1 || capacity > 500) return bad(res, "Capacity must be 1 to 500");
  if (!/^img\/[\w-]+\.(jpg|jpeg|png|webp)$/.test(image)) return bad(res, "Image must look like img/name.jpg");
  if (image.length > 100 || !existsSync(path.join(__dirname, "public", image)))
    return bad(res, "Choose a photo in public/img.");
  if (!description) return bad(res, "Description is required");
  const result = await pool.query(
    `INSERT INTO events (title, category, event_date, event_time, place, capacity, image, description, is_new_year)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING ${EVENT_COLUMNS}`,
    [title, category, date, time, place, capacity, image, description, newYear],
  );
  res.status(201).json(result.rows[0]);
});

app.delete("/api/events/:id", admin, async (req, res) => {
  const id = integer(req.params.id);
  if (!Number.isInteger(id) || id < 1 || id > 2147483647)
    return res.status(404).json({ error: "Event not found" });
  const result = await pool.query("DELETE FROM events WHERE id = $1", [id]);
  if (!result.rowCount) return res.status(404).json({ error: "Event not found" });
  res.status(204).end();
});

// A single PostgreSQL statement claims seats and records the submission atomically.
async function bookEvent(body, name, email, res) {
  const id = integer(body.eventId);
  const guests = integer(body.guests);
  if (!Number.isInteger(id) || id < 1 || id > 2147483647) return bad(res, "Unknown event");
  if (!Number.isInteger(guests) || guests < 1 || guests > 10) return bad(res, "Choose 1 to 10 guests.");
  const result = await pool.query(
    `WITH reserved AS (
      UPDATE events SET booked = booked + $1
      WHERE id = $2 AND booked + $1 <= capacity
        AND event_date + event_time > CURRENT_TIMESTAMP AT TIME ZONE 'Asia/Almaty'
      RETURNING id, booked, title
    )
    INSERT INTO messages (name,email,topic,guests,message,event_id)
    SELECT $3,$4,'Event booking',$1,'Reservation for ' || title,id FROM reserved
    RETURNING id, (SELECT booked FROM reserved) AS booked`,
    [guests, id, name, email],
  );
  if (!result.rowCount)
    return bad(res, "Booking closed or not enough seats. Refresh the page to check availability.");
  res.status(201).json(result.rows[0]);
}

app.post("/api/messages", async (req, res) => {
  const body = req.body || {};
  const [name, email, topic, message] = ["name", "email", "topic", "message"].map((key) => text(body[key]));
  const guests = topic === "Group booking" ? integer(body.guests) : null;
  if (name.length < 2 || name.length > 80) return bad(res, "Name is required (2 to 80 characters)");
  if (!isEmail(email) || email.length > 120) return bad(res, "A valid email is required");
  if (topic === "Event booking") return bookEvent(body, name, email, res);
  if (!TOPICS.includes(topic)) return bad(res, "Topic is wrong");
  if (guests !== null && (!Number.isInteger(guests) || guests < 2 || guests > 50))
    return bad(res, "Guests must be 2 to 50");
  if (message.length < 10 || message.length > 300) return bad(res, "Message must be 10 to 300 characters");
  const result = await pool.query(
    "INSERT INTO messages (name, email, topic, guests, message) VALUES ($1,$2,$3,$4,$5) RETURNING *",
    [name, email, topic, guests, message],
  );
  res.status(201).json(result.rows[0]);
});

app.get("/api/messages", admin, async (req, res) => {
  const result = await pool.query(
    "SELECT m.*, e.title, to_char(e.event_date,'YYYY-MM-DD') AS date FROM messages m LEFT JOIN events e ON m.event_id=e.id ORDER BY m.id DESC",
  );
  res.json(result.rows);
});

app.use("/api", (req, res) => res.status(404).json({ error: "Route not found" }));
app.use((error, req, res, next) => {
  console.error("Request failed:", error.message);
  const status = error.status === 400 ? 400 : 500;
  res.status(status).json({ error: status === 400 ? "Invalid JSON" : "Server error, please try later" });
});

module.exports = { app, pool };
const port = Number(process.env.PORT || 3000);
if (require.main === module) {
  pool
    .query("SELECT m.event_id, e.is_new_year FROM messages m LEFT JOIN events e ON e.id=m.event_id LIMIT 0")
    .then(() => {
      app.listen(port, "127.0.0.1", () => {
        console.log(`Website: http://localhost:${port}`);
        console.log(`Admin: http://localhost:${port}/admin.html`);
      });
    })
    .catch((error) => {
      console.error("Cannot open PostgreSQL. Check .env and run npm run setup.", error.message);
      process.exitCode = 1;
      pool.end();
    });
}
