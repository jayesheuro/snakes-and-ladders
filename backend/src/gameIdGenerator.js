/**
 * Generates a 4-character alphanumeric Game ID (uppercase).
 * e.g. "78U9", "A3KX"
 */

const CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // Omit ambiguous chars: 0/O, 1/I

function generateGameId(existingIds = new Set()) {
  let id;
  let attempts = 0;
  do {
    id = Array.from({ length: 4 }, () => CHARS[Math.floor(Math.random() * CHARS.length)]).join('');
    attempts++;
    if (attempts > 1000) throw new Error('Could not generate unique game ID');
  } while (existingIds.has(id));
  return id;
}

module.exports = { generateGameId };
