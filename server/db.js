// AgriConnect - SQLite Database Bridge (Node.js)
// Developer: Varsha Patil

const { DatabaseSync } = require('node:sqlite');
const path = require('path');
const fs = require('fs');
const os = require('os');

const bundledDbPath = path.resolve(__dirname, '../database/agriconnect.db');
const isServerless = Boolean(process.env.VERCEL);
const dbPath = isServerless ? path.join(os.tmpdir(), 'agriconnect.db') : bundledDbPath;

if (isServerless) {
  if (!fs.existsSync(dbPath)) {
    if (fs.existsSync(bundledDbPath)) {
      fs.copyFileSync(bundledDbPath, dbPath);
    } else {
      console.warn(`[WARN] Bundled database file not found at ${bundledDbPath}.`);
    }
  }
} else if (!fs.existsSync(dbPath)) {
  console.warn(`[WARN] Database file not found at ${dbPath}. Seed database first.`);
}

const db = new DatabaseSync(dbPath);

// Enable foreign keys; use WAL locally for multi-service concurrency, DELETE on serverless /tmp
db.exec('PRAGMA foreign_keys = ON;');
db.exec(isServerless ? 'PRAGMA journal_mode = DELETE;' : 'PRAGMA journal_mode = WAL;');

function queryAll(sql, params = []) {
  try {
    const stmt = db.prepare(sql);
    return stmt.all(...params);
  } catch (err) {
    console.error(`[DB ERROR queryAll] ${err.message} in SQL: ${sql}`, params);
    throw err;
  }
}

function queryOne(sql, params = []) {
  try {
    const stmt = db.prepare(sql);
    const rows = stmt.all(...params);
    return rows.length > 0 ? rows[0] : null;
  } catch (err) {
    console.error(`[DB ERROR queryOne] ${err.message} in SQL: ${sql}`, params);
    throw err;
  }
}

function run(sql, params = []) {
  try {
    const stmt = db.prepare(sql);
    return stmt.run(...params);
  } catch (err) {
    console.error(`[DB ERROR run] ${err.message} in SQL: ${sql}`, params);
    throw err;
  }
}

function exec(sql) {
  return db.exec(sql);
}

module.exports = {
  db,
  queryAll,
  queryOne,
  run,
  exec
};
