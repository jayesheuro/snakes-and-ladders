/**
 * Classic Snakes and Ladders board positions.
 * Key = landing square, Value = destination square.
 */

const SNAKES = {
    99: 7,
    95: 75,
    92: 88,
    89: 68,
    74: 53,
    64: 60,
    62: 19,
    49: 11,
    46: 25,
    16: 6,
};

const LADDERS = {
    2: 38,
    7: 14,
    8: 31,
    15: 26,
    21: 42,
    28: 84,
    36: 44,
    51: 67,
    71: 91,
    78: 98,
    87: 94,
};

const PLAYER_COLORS = ["#EF4444", "#3B82F6", "#22C55E", "#F59E0B"];

const DISCONNECT_KICK_TIMEOUT_MS = 0; // No auto-kick; host decides manually
const MAX_PLAYERS = 4;
const MIN_PLAYERS_TO_START = 2;
const WINNING_POSITION = 100;

module.exports = {
    SNAKES,
    LADDERS,
    PLAYER_COLORS,
    MAX_PLAYERS,
    MIN_PLAYERS_TO_START,
    WINNING_POSITION,
};
