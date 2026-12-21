const test = require("node:test");
const assert = require("node:assert/strict");
const { randomUUID } = require("node:crypto");
const { once } = require("node:events");
const { readFileSync } = require("node:fs");
const path = require("node:path");
const schema = "check_" + randomUUID().replaceAll("-", "");
// Restrict all queries in this test process to a new, empty test schema.
process.env.PGOPTIONS = "-c search_path=" + schema;
process.env.ADMIN_TOKEN = randomUUID();
const { app, pool } = require("../server");

test("Public forms, protected admin routes and seat counts", async (t) => {
  await pool.query("CREATE SCHEMA " + schema);
  t.after(async () => {
    await pool.query("DROP SCHEMA " + schema + " CASCADE");
    await pool.end();
  });
  const scope = await pool.query("SELECT current_schema()");
  assert.equal(scope.rows[0].current_schema, schema);
  for (const file of ["schema.sql", "seed.sql"]) {
    await pool.query(readFileSync(path.join(__dirname, "../database", file), "utf8"));
  }
  const server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(() => server.close());
  const request = (path, method = "GET", data, admin = false) =>
    fetch("http://127.0.0.1:" + server.address().port + "/api/" + path, {
      method,
      headers: {
        "Content-Type": "application/json",
        ...(admin && { Authorization: "Bearer " + process.env.ADMIN_TOKEN }),
      },
      body: JSON.stringify(data),
    });
  const cards = await request("events");
  assert.equal(cards.status, 200);
  const seeded = await cards.json();
  assert.equal(seeded.length, 14);
  assert.equal(seeded.filter((event) => event.is_new_year).length, 4);
  assert.equal((await request("events", "POST", {}, true)).status, 400);
  assert.equal((await request("messages", "POST", {})).status, 400);
  const guest = { name: "Demo", email: "demo@example.org", guests: 2 };
  const message = { ...guest, topic: "Group booking", message: "Group of two for lunch" };
  for (const [path, method] of [
    ["messages", "GET"],

    ["events", "POST"],
    ["events/1", "DELETE"],
  ]) {
    assert.equal((await request(path, method)).status, 401);
  }
  assert.equal((await request("messages", "POST", { ...message, guests: 1 })).status, 400);
  assert.equal((await request("messages", "POST", message)).status, 201);
  const mail = await (await request("messages", "GET", undefined, true)).json();
  assert.equal(mail[0].message, message.message);
  const event = {
    title: "Test lunch",
    category: "food",
    date: "2099-04-09",
    time: "13:30",
    place: "Hall",
    description: "Test",
    capacity: 2,
    newYear: true,
  };
  const add = async (date) => {
    const response = await request("events", "POST", { ...event, date }, true);
    assert.equal(response.status, 201);
    return (await response.json()).id;
  };
  assert.equal((await request("events", "POST", { ...event, newYear: "no" }, true)).status, 400);
  const id = await add(event.date);
  const past = await add("2000-01-01");
  const reserve = (id, person = guest) =>
    request("messages", "POST", { ...person, topic: "Event booking", eventId: id });
  assert.equal((await reserve(past)).status, 400);
  assert.equal((await reserve(id, { ...guest, email: "bad" })).status, 400);
  assert.equal((await reserve(id, { ...guest, guests: 0 })).status, 400);
  const results = await Promise.all([reserve(id), reserve(id)]);
  assert.deepEqual(results.map((r) => r.status).sort(), [201, 400]);
  const events = await (await request("events")).json();
  assert.equal(events.find((e) => e.id === id).booked, 2);
  assert.equal(events.find((e) => e.id === id).is_new_year, true);
  assert.equal(events.find((e) => e.id === id).date, event.date);
  const bookings = await (await request("messages", "GET", undefined, true)).json();
  assert.equal(bookings[0].guests, 2);
  assert.equal(bookings[0].event_id, id);
  for (const key of [id, past])
    assert.equal((await request("events/" + key, "DELETE", undefined, true)).status, 204);
  assert.equal((await request("events/" + id, "DELETE", undefined, true)).status, 404);
  const remaining = await (await request("messages", "GET", undefined, true)).json();
  assert.deepEqual(
    remaining.map((row) => row.message),
    [message.message],
  );
});
