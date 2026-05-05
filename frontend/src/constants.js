export const SNAKES = {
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

export const LADDERS = {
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

/**
 * Convert a board square (1-100) to { row, col } in the 10×10 grid.
 * Row 0 = top (squares 91-100), Row 9 = bottom (squares 1-10).
 * Boustrophedon: even rows from bottom go left→right, odd rows go right→left.
 */
export function squareToGridPos(square) {
  const z = square - 1;                        // 0-indexed
  const rowFromBottom = Math.floor(z / 10);    // 0 = bottom row
  const posInRow = z % 10;
  const col = rowFromBottom % 2 === 0 ? posInRow : 9 - posInRow;
  const row = 9 - rowFromBottom;               // flip so row 0 = top
  return { row, col };
}

/**
 * Return the center of a square as a fraction of the board (0..1).
 * Used for SVG overlay positioning.
 */
export function squareToCenter(square) {
  const { row, col } = squareToGridPos(square);
  return {
    x: (col + 0.5) / 10,
    y: (row + 0.5) / 10,
  };
}

/** Build the sequence of squares a token hops through from `from` to `rawDest`.
 *  Does NOT include the snake/ladder slide — that's a separate animation phase.
 *  Returns array of square numbers to visit, not including `from` itself.
 */
export function buildHopPath(from, rawDest) {
  const path = [];
  for (let s = from + 1; s <= rawDest; s++) path.push(s);
  return path;
}
