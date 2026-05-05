/**
 * Lightweight file-based persistence using db.json.
 * Uses write-to-temp-then-rename to prevent corruption on crash.
 */

const fs = require('fs');
const path = require('path');

const DB_PATH = path.join(__dirname, '..', 'db.json');
// Temp file must live on the same drive/volume as db.json for atomic rename to work
const DB_DIR = path.dirname(DB_PATH);

function readDb() {
  try {
    if (!fs.existsSync(DB_PATH)) {
      return { games: {} };
    }
    const raw = fs.readFileSync(DB_PATH, 'utf-8');
    return JSON.parse(raw);
  } catch {
    return { games: {} };
  }
}

function writeDb(data) {
  const tmpPath = path.join(DB_DIR, `db_${Date.now()}.json.tmp`);
  fs.writeFileSync(tmpPath, JSON.stringify(data, null, 2), 'utf-8');
  fs.renameSync(tmpPath, DB_PATH);
}

function getGame(gameId) {
  const db = readDb();
  return db.games[gameId] || null;
}

function saveGame(gameId, gameState) {
  const db = readDb();
  db.games[gameId] = gameState;
  writeDb(db);
}

function deleteGame(gameId) {
  const db = readDb();
  delete db.games[gameId];
  writeDb(db);
}

function getAllGames() {
  return readDb().games;
}

module.exports = { getGame, saveGame, deleteGame, getAllGames };
