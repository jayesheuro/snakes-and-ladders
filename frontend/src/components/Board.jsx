import React, { useMemo, useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { SNAKES, LADDERS, squareToGridPos, squareToCenter } from '../constants';

// ─── Grid builder ─────────────────────────────────────────────────────────────
function buildGrid() {
  const grid = [];
  for (let row = 0; row < 10; row++) {
    const rowArr = [];
    for (let col = 0; col < 10; col++) {
      const rowFromBottom = 9 - row;
      const square =
        rowFromBottom % 2 === 0
          ? rowFromBottom * 10 + col + 1
          : rowFromBottom * 10 + (9 - col) + 1;
      rowArr.push(square);
    }
    grid.push(rowArr);
  }
  return grid;
}
const GRID = buildGrid();

function getCellStyle(square) {
  if (SNAKES[square] !== undefined) return 'bg-red-950/60 border-red-900';
  if (LADDERS[square] !== undefined) return 'bg-emerald-950/60 border-emerald-900';
  const row = Math.floor((square - 1) / 10);
  const col = (square - 1) % 10;
  return (row + col) % 2 === 0 ? 'bg-gray-800 border-gray-700' : 'bg-gray-750 border-gray-700';
}

// ─── SVG overlay: snakes & ladders ────────────────────────────────────────────

/**
 * Build a smooth cubic bezier path for a snake from head to tail.
 * Snakes curve and wiggle to look organic.
 */
function snakePath(x1, y1, x2, y2, W, H) {
  const sx = x1 * W, sy = y1 * H;
  const ex = x2 * W, ey = y2 * H;
  const mx = (sx + ex) / 2;
  const my = (sy + ey) / 2;
  // Perpendicular offset for the S-curve
  const dx = ex - sx, dy = ey - sy;
  const len = Math.sqrt(dx * dx + dy * dy) || 1;
  const nx = -dy / len, ny = dx / len;
  const bulge = Math.min(W, H) * 0.12;
  const c1x = sx + dx * 0.25 + nx * bulge;
  const c1y = sy + dy * 0.25 + ny * bulge;
  const c2x = sx + dx * 0.75 - nx * bulge;
  const c2y = sy + dy * 0.75 - ny * bulge;
  return `M ${sx} ${sy} C ${c1x} ${c1y}, ${c2x} ${c2y}, ${ex} ${ey}`;
}

/**
 * Build a ladder as two parallel rails + rungs.
 */
function LadderSVG({ from, to, W, H }) {
  const c1 = squareToCenter(from);
  const c2 = squareToCenter(to);
  const x1 = c1.x * W, y1 = c1.y * H;
  const x2 = c2.x * W, y2 = c2.y * H;

  const dx = x2 - x1, dy = y2 - y1;
  const len = Math.sqrt(dx * dx + dy * dy) || 1;
  const nx = (-dy / len) * 4, ny = (dx / len) * 4; // rail offset

  // Left and right rails
  const lx1 = x1 - nx, ly1 = y1 - ny;
  const lx2 = x2 - nx, ly2 = y2 - ny;
  const rx1 = x1 + nx, ry1 = y1 + ny;
  const rx2 = x2 + nx, ry2 = y2 + ny;

  // Rungs evenly spaced
  const numRungs = Math.max(3, Math.round(len / 18));
  const rungs = [];
  for (let i = 1; i < numRungs; i++) {
    const t = i / numRungs;
    const lrx = lx1 + (lx2 - lx1) * t;
    const lry = ly1 + (ly2 - ly1) * t;
    const rrx = rx1 + (rx2 - rx1) * t;
    const rry = ry1 + (ry2 - ry1) * t;
    rungs.push(<line key={i} x1={lrx} y1={lry} x2={rrx} y2={rry} stroke="#86efac" strokeWidth="1.5" strokeOpacity="0.7" />);
  }

  return (
    <g>
      {/* Rails */}
      <line x1={lx1} y1={ly1} x2={lx2} y2={ly2} stroke="#4ade80" strokeWidth="2" strokeOpacity="0.85" />
      <line x1={rx1} y1={ry1} x2={rx2} y2={ry2} stroke="#4ade80" strokeWidth="2" strokeOpacity="0.85" />
      {rungs}
      {/* Base circle */}
      <circle cx={x1} cy={y1} r="4" fill="#4ade80" fillOpacity="0.9" />
      {/* Top arrow */}
      <circle cx={x2} cy={y2} r="3" fill="#bbf7d0" fillOpacity="0.9" />
    </g>
  );
}

function SnakeSVG({ from, to, W, H }) {
  const c1 = squareToCenter(from);
  const c2 = squareToCenter(to);
  const d = snakePath(c1.x, c1.y, c2.x, c2.y, W, H);

  // Head position
  const hx = c1.x * W, hy = c1.y * H;
  // Tail position
  const tx = c2.x * W, ty = c2.y * H;

  return (
    <g>
      {/* Body */}
      <path
        d={d}
        fill="none"
        stroke="#f87171"
        strokeWidth="4"
        strokeOpacity="0.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Outline for depth */}
      <path
        d={d}
        fill="none"
        stroke="#7f1d1d"
        strokeWidth="6"
        strokeOpacity="0.3"
        strokeLinecap="round"
      />
      {/* Head circle */}
      <circle cx={hx} cy={hy} r="5" fill="#ef4444" fillOpacity="0.95" />
      {/* Eyes */}
      <circle cx={hx - 2} cy={hy - 1.5} r="1.2" fill="white" />
      <circle cx={hx + 2} cy={hy - 1.5} r="1.2" fill="white" />
      {/* Tail dot */}
      <circle cx={tx} cy={ty} r="3" fill="#fca5a5" fillOpacity="0.8" />
    </g>
  );
}

// ─── Animated token ───────────────────────────────────────────────────────────

/**
 * Renders a single player token that hops step-by-step then slides on snake/ladder.
 * `animPath` = array of square numbers to visit in order (the full journey).
 * When animPath is null/empty, token just sits at `position`.
 */
function PlayerToken({ player, position, animPath, onAnimDone, stackIndex, stackSize }) {
  const { row, col } = squareToGridPos(position);
  const [currentSquare, setCurrentSquare] = useState(position);
  const stepRef = useRef(0);
  const timerRef = useRef(null);

  useEffect(() => {
    if (!animPath || animPath.length === 0) {
      setCurrentSquare(position);
      return;
    }
    stepRef.current = 0;
    setCurrentSquare(animPath[0]);

    function advance() {
      stepRef.current += 1;
      if (stepRef.current < animPath.length) {
        setCurrentSquare(animPath[stepRef.current]);
        // Hops are fast; snake/ladder slide (last segment) is slower
        const isLastStep = stepRef.current === animPath.length - 1;
        timerRef.current = setTimeout(advance, isLastStep ? 400 : 120);
      } else {
        onAnimDone?.();
      }
    }
    timerRef.current = setTimeout(advance, 120);
    return () => clearTimeout(timerRef.current);
  }, [animPath]); // eslint-disable-line react-hooks/exhaustive-deps

  // Sync when no animation
  useEffect(() => {
    if (!animPath || animPath.length === 0) setCurrentSquare(position);
  }, [position, animPath]);

  const { row: r, col: c } = squareToGridPos(currentSquare);

  // Position as % of board
  const offsetX = stackSize > 1 ? (stackIndex % 2 === 0 ? -18 : 18) : 0;
  const offsetY = stackSize > 2 ? (stackIndex < 2 ? -12 : 12) : 0;

  const tokenSize = stackSize > 2 ? 28 : 34;

  return (
    <motion.div
      key={player.id}
      animate={{
        left: `${(c + 0.5) * 10}%`,
        top: `${(r + 0.5) * 10}%`,
        x: `calc(-50% + ${offsetX}%)`,
        y: `calc(-50% + ${offsetY}%)`,
      }}
      transition={{ type: 'spring', stiffness: 260, damping: 22, mass: 0.8 }}
      style={{
        position: 'absolute',
        width: tokenSize,
        height: tokenSize,
        borderRadius: '50%',
        backgroundColor: player.color,
        border: `2.5px solid ${player.connected ? 'white' : '#6b7280'}`,
        opacity: player.connected ? 1 : 0.5,
        boxShadow: `0 2px 8px rgba(0,0,0,0.5)`,
        zIndex: 10,
        pointerEvents: 'none',
      }}
      title={player.name}
    />
  );
}

// ─── Main Board ───────────────────────────────────────────────────────────────

export default function Board({ players, lastMove }) {
  const boardRef = useRef(null);
  const [boardSize, setBoardSize] = useState({ W: 500, H: 500 });

  // Track board pixel size for SVG overlay
  useEffect(() => {
    if (!boardRef.current) return;
    const obs = new ResizeObserver((entries) => {
      const { width, height } = entries[0].contentRect;
      setBoardSize({ W: width, H: height });
    });
    obs.observe(boardRef.current);
    return () => obs.disconnect();
  }, []);

  // Build per-player animation paths from lastMove
  const [animPaths, setAnimPaths] = useState({});
  const [animDone, setAnimDone] = useState({});

  useEffect(() => {
    if (!lastMove) return;
    const { playerId, from, rawNewPosition, finalPosition, event } = lastMove;

    // Build hop path: from+1 … rawNewPosition (capped at 100)
    const hopEnd = Math.min(rawNewPosition, 100);
    const hops = [];
    for (let s = from + 1; s <= hopEnd; s++) hops.push(s);

    // If snake/ladder, append the slide destination
    if (event && finalPosition !== hopEnd) {
      hops.push(finalPosition);
    }

    if (hops.length === 0) return;

    setAnimDone((prev) => ({ ...prev, [playerId]: false }));
    setAnimPaths((prev) => ({ ...prev, [playerId]: hops }));
  }, [lastMove]);

  const handleAnimDone = (playerId) => {
    setAnimDone((prev) => ({ ...prev, [playerId]: true }));
    setAnimPaths((prev) => ({ ...prev, [playerId]: null }));
  };

  // Group players by position for stacking (use animated position)
  const activePlayers = players.filter((p) => !p.kicked);

  const { W, H } = boardSize;

  return (
    <div className="w-full aspect-square max-w-[600px] mx-auto select-none">
      {/* Grid */}
      <div
        ref={boardRef}
        className="relative w-full h-full border-2 border-gray-600 rounded-xl overflow-hidden shadow-2xl"
        style={{ display: 'grid', gridTemplateColumns: 'repeat(10, 1fr)', gridTemplateRows: 'repeat(10, 1fr)' }}
      >
        {/* Cells */}
        {GRID.map((row) =>
          row.map((square) => {
            const isSnakeHead = SNAKES[square] !== undefined;
            const isLadderBase = LADDERS[square] !== undefined;

            return (
              <div
                key={square}
                className={`relative flex flex-col items-center justify-center border ${getCellStyle(square)}`}
                style={{ minWidth: 0, minHeight: 0 }}
              >
                <span
                  className={`text-[7px] sm:text-[9px] font-bold leading-none select-none z-10 ${
                    isSnakeHead ? 'text-red-400' : isLadderBase ? 'text-emerald-400' : 'text-gray-500'
                  }`}
                >
                  {square}
                </span>
              </div>
            );
          })
        )}

        {/* SVG overlay for snakes & ladders */}
        <svg
          style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none', zIndex: 2 }}
          viewBox={`0 0 ${W} ${H}`}
          preserveAspectRatio="none"
        >
          {/* Ladders first (behind snakes) */}
          {Object.entries(LADDERS).map(([from, to]) => (
            <LadderSVG key={`l-${from}`} from={Number(from)} to={Number(to)} W={W} H={H} />
          ))}
          {/* Snakes on top */}
          {Object.entries(SNAKES).map(([from, to]) => (
            <SnakeSVG key={`s-${from}`} from={Number(from)} to={Number(to)} W={W} H={H} />
          ))}
        </svg>

        {/* Animated player tokens */}
        {activePlayers.map((player, idx) => {
          const stackPlayers = activePlayers.filter((p) => p.position === player.position);
          const stackIndex = stackPlayers.indexOf(player);
          return (
            <PlayerToken
              key={player.id}
              player={player}
              position={player.position}
              animPath={animPaths[player.id] || null}
              onAnimDone={() => handleAnimDone(player.id)}
              stackIndex={stackIndex}
              stackSize={stackPlayers.length}
            />
          );
        })}
      </div>
    </div>
  );
}
