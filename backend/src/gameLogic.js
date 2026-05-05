/**
 * Core game logic: dice rolling, movement, snake/ladder resolution, win detection.
 */

const { SNAKES, LADDERS, WINNING_POSITION } = require('./constants');

/**
 * Roll a single six-sided die.
 */
function rollDie() {
  return Math.floor(Math.random() * 6) + 1;
}

/**
 * Resolve a position after applying snakes and ladders.
 * Returns { finalPosition, event: null | { type: 'snake'|'ladder', from, to } }
 */
function resolvePosition(rawPosition) {
  if (SNAKES[rawPosition] !== undefined) {
    return { finalPosition: SNAKES[rawPosition], event: { type: 'snake', from: rawPosition, to: SNAKES[rawPosition] } };
  }
  if (LADDERS[rawPosition] !== undefined) {
    return { finalPosition: LADDERS[rawPosition], event: { type: 'ladder', from: rawPosition, to: LADDERS[rawPosition] } };
  }
  return { finalPosition: rawPosition, event: null };
}

/**
 * Process a dice roll for the current player.
 * Returns updated game state + move result metadata.
 *
 * Rules:
 * - If new position > 100, the player stays (bounce-back not needed per spec: first to reach exactly 100).
 *   We implement: must land exactly on 100; overshoot = stay.
 */
function processDiceRoll(game) {
  const diceValue = rollDie();
  const currentPlayer = game.players[game.turnIndex];
  const rawNewPosition = currentPlayer.position + diceValue;

  let finalPosition = currentPlayer.position; // default: stay on overshoot
  let event = null;

  if (rawNewPosition <= WINNING_POSITION) {
    const resolved = resolvePosition(rawNewPosition);
    finalPosition = resolved.finalPosition;
    event = resolved.event;
  }

  const won = finalPosition === WINNING_POSITION;

  // Update player position
  game.players[game.turnIndex] = {
    ...currentPlayer,
    position: finalPosition,
  };

  // Advance turn to next active (non-kicked) player if game not won
  if (!won) {
    game.turnIndex = getNextActiveTurnIndex(game);
  } else {
    game.status = 'finished';
    game.winnerId = currentPlayer.id;
  }

  return {
    game,
    moveResult: {
      playerId: currentPlayer.id,
      playerName: currentPlayer.name,
      diceValue,
      from: currentPlayer.position,
      rawNewPosition,
      finalPosition,
      event,
      won,
    },
  };
}

/**
 * Get the next turn index, skipping kicked/offline players.
 * Cycles through active players only.
 */
function getNextActiveTurnIndex(game) {
  const total = game.players.length;
  let next = (game.turnIndex + 1) % total;
  let attempts = 0;
  while (attempts < total) {
    const p = game.players[next];
    if (!p.kicked) return next;
    next = (next + 1) % total;
    attempts++;
  }
  // Fallback (shouldn't happen if at least 1 active player)
  return game.turnIndex;
}

/**
 * Check if the game should be auto-finished (only 1 active player left).
 */
function checkAutoFinish(game) {
  const active = game.players.filter((p) => !p.kicked);
  return active.length < 2;
}

module.exports = { rollDie, resolvePosition, processDiceRoll, getNextActiveTurnIndex, checkAutoFinish };
