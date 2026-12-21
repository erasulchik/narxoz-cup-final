require("dotenv").config({ quiet: true });
const { Client } = require("pg");
const fs = require("node:fs");
const path = require("node:path");
const readSql = (file) => fs.readFileSync(path.join(__dirname, file), "utf8");

async function setup() {
  if (!process.env.PGDATABASE)
    throw new Error("Copy env.example to .env and set your PostgreSQL credentials first.");
  // Only create the dedicated local database. Custom databases must already exist.
  if (process.env.PGDATABASE === "narxoz_cup_final") {
    const root = new Client({ database: "postgres" });
    await root.connect();
    try {
      const exists = await root.query("SELECT 1 FROM pg_database WHERE datname = $1", [process.env.PGDATABASE]);
      if (!exists.rowCount) await root.query("CREATE DATABASE narxoz_cup_final");
    } finally {
      await root.end();
    }
  }
  const db = new Client();
  await db.connect();
  try {
    await db.query("BEGIN");
    const { rows } = await db.query("SELECT to_regclass('events') AS existing");
    await db.query(readSql("schema.sql"));
    if (!rows[0].existing) {
      await db.query(readSql("seed.sql"));
    } else {
      // Upgrade the previous assessment build once, retaining all existing records.
      const column = await db.query(`SELECT 1 FROM pg_attribute
        WHERE attrelid = 'events'::regclass AND attname = 'is_new_year' AND NOT attisdropped`);
      if (!column.rowCount) {
        await db.query("ALTER TABLE events ADD COLUMN is_new_year BOOLEAN NOT NULL DEFAULT FALSE");
        const additions = readSql("seed.sql").split("-- New Year additions")[1];
        await db.query(additions);
      }
    }
    await db.query("SELECT event_id FROM messages LIMIT 0");
    await db.query("SELECT to_char(event_time, 'HH24:MI') FROM events LIMIT 0");
    await db.query("COMMIT");
    console.log("PostgreSQL is ready. Run npm start.");
  } catch (error) {
    await db.query("ROLLBACK");
    throw error;
  } finally {
    await db.end();
  }
}
setup().catch((error) => {
  console.error("Setup failed. Check the PostgreSQL service and .env settings.", error.message);
  process.exitCode = 1;
});
