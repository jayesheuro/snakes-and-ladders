import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import Board from './Board';
import Dice from './Dice';
import PlayerPanel from './PlayerPanel';
import MoveLog from './MoveLog';

export default function GameScreen({ game, myPlayerId, lastMove, onRollDice, onKickPlayer, onLeave }) {
  const [isRolling, setIsRolling] = useState(false);
  const [moveLog, setMoveLog] = useState([]);
  const [eventBanner, setEventBanner] = useState(null);
  const [sideOpen, setSideOpen] = useState(false); // mobile side panel toggle

  const currentTurnPlayer = game.players[game.turnIndex];
  const isMyTurn = currentTurnPlayer?.id === myPlayerId;
  const isPaused = game.status === 'paused';
  const canRoll = isMyTurn && !isPaused && game.status === 'playing';

  const playerColorMap = {};
  game.players.forEach((p) => { playerColorMap[p.id] = p.color; });

  useEffect(() => {
    if (!lastMove) return;

    setMoveLog((prev) => [...prev, { ...lastMove, color: playerColorMap[lastMove.playerId] || '#fff' }]);

    if (lastMove.event?.type === 'snake') {
      setEventBanner({ text: `🐍 ${lastMove.playerName} hit a snake!`, type: 'snake' });
    } else if (lastMove.event?.type === 'ladder') {
      setEventBanner({ text: `🪜 ${lastMove.playerName} climbed a ladder!`, type: 'ladder' });
    } else if (lastMove.won) {
      setEventBanner({ text: `🏆 ${lastMove.playerName} reached 100!`, type: 'win' });
    } else {
      setEventBanner(null);
    }

    setIsRolling(true);
    const rollTimer = setTimeout(() => setIsRolling(false), 700);
    const bannerTimer = setTimeout(() => setEventBanner(null), 3000);
    return () => { clearTimeout(rollTimer); clearTimeout(bannerTimer); };
  }, [lastMove]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleRoll = useCallback(() => {
    if (!canRoll || isRolling) return;
    onRollDice();
  }, [canRoll, isRolling, onRollDice]);

  return (
    <div className="h-screen bg-gray-950 flex flex-col overflow-hidden">

      {/* ── Top bar ── */}
      <div className="flex items-center justify-between px-3 py-2 bg-gray-900 border-b border-gray-800 flex-shrink-0">
        <div className="flex items-center gap-2">
          <span className="text-base">🐍🎲</span>
          <span className="font-bold text-white text-sm hidden sm:inline">Snakes & Ladders</span>
        </div>

        {/* Turn pill — always visible in header on mobile */}
        <div className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold ${
          isPaused ? 'bg-yellow-900 text-yellow-300' :
          isMyTurn ? 'bg-indigo-700 text-white' : 'bg-gray-800 text-gray-300'
        }`}>
          {isPaused ? '⏸ Paused' : currentTurnPlayer ? (
            <>
              <span
                className="w-2 h-2 rounded-full inline-block"
                style={{ backgroundColor: currentTurnPlayer.color }}
              />
              {isMyTurn ? 'Your turn' : `${currentTurnPlayer.name}'s turn`}
            </>
          ) : null}
        </div>

        <div className="flex items-center gap-2">
          <span className="font-mono text-indigo-400 font-bold tracking-widest bg-gray-800 px-2 py-0.5 rounded text-xs">
            {game.gameId}
          </span>
          {/* Mobile: toggle side panel */}
          <button
            onClick={() => setSideOpen((v) => !v)}
            className="lg:hidden text-gray-400 hover:text-white text-xs bg-gray-800 px-2 py-1 rounded transition-colors"
          >
            {sideOpen ? '✕' : '☰'}
          </button>
          <button onClick={onLeave} className="text-xs text-gray-500 hover:text-red-400 transition-colors">
            Leave
          </button>
        </div>
      </div>

      {/* ── Paused banner ── */}
      <AnimatePresence>
        {isPaused && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="bg-yellow-900 border-b border-yellow-700 text-yellow-200 text-xs text-center py-1.5 px-4 font-semibold flex-shrink-0"
          >
            ⏸ Game paused — waiting for disconnected player to reconnect
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Main content ── */}
      <div className="flex flex-1 overflow-hidden">

        {/* Board + dice column — always visible */}
        <div className="flex flex-col flex-1 min-w-0 overflow-hidden">
          {/* Board — takes all available space */}
          <div className="flex-1 flex items-center justify-center p-2 min-h-0">
            <Board players={game.players} lastMove={lastMove} />
          </div>

          {/* Dice strip — fixed at bottom of board column */}
          <div className="flex-shrink-0 flex items-center justify-center gap-4 px-4 py-3 bg-gray-900 border-t border-gray-800">
            <Dice value={lastMove?.diceValue} isRolling={isRolling} />

            <div className="flex flex-col items-center gap-1 flex-1 max-w-[200px]">
              <button
                onClick={handleRoll}
                disabled={!canRoll || isRolling}
                className={`w-full py-3 rounded-xl font-bold text-sm transition-all ${
                  canRoll && !isRolling
                    ? 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg shadow-indigo-900/40 active:scale-95'
                    : 'bg-gray-800 text-gray-500 cursor-not-allowed'
                }`}
              >
                {isRolling ? 'Rolling…' :
                 isPaused ? '⏸ Paused' :
                 isMyTurn ? '🎲 Roll Dice' :
                 `${currentTurnPlayer?.name}…`}
              </button>

              {/* Event banner inline under button */}
              <AnimatePresence>
                {eventBanner && (
                  <motion.div
                    initial={{ opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    className={`text-xs font-semibold text-center px-3 py-1 rounded-lg w-full ${
                      eventBanner.type === 'snake' ? 'bg-red-950 text-red-300' :
                      eventBanner.type === 'ladder' ? 'bg-emerald-950 text-emerald-300' :
                      'bg-yellow-950 text-yellow-300'
                    }`}
                  >
                    {eventBanner.text}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>

        {/* ── Side panel — desktop always visible, mobile slide-in ── */}
        <AnimatePresence>
          {(sideOpen || true) && ( // always render on desktop; mobile controlled by sideOpen
            <motion.div
              className={`
                flex-shrink-0 flex flex-col gap-3 overflow-y-auto p-3
                bg-gray-950 border-l border-gray-800
                ${sideOpen ? 'flex' : 'hidden lg:flex'}
                w-72
              `}
            >
              <PlayerPanel
                players={game.players}
                turnIndex={game.turnIndex}
                myPlayerId={myPlayerId}
                hostId={game.hostId}
                onKickPlayer={onKickPlayer}
                gamePaused={isPaused}
              />
              <MoveLog moves={moveLog} />
            </motion.div>
          )}
        </AnimatePresence>

        {/* Mobile side panel overlay */}
        <AnimatePresence>
          {sideOpen && (
            <>
              {/* Backdrop */}
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="lg:hidden fixed inset-0 bg-black/60 z-20"
                onClick={() => setSideOpen(false)}
              />
              {/* Drawer */}
              <motion.div
                initial={{ x: '100%' }}
                animate={{ x: 0 }}
                exit={{ x: '100%' }}
                transition={{ type: 'spring', stiffness: 300, damping: 30 }}
                className="lg:hidden fixed right-0 top-0 bottom-0 w-72 bg-gray-950 border-l border-gray-800 z-30 flex flex-col gap-3 overflow-y-auto p-4"
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="text-sm font-bold text-white">Players & Log</span>
                  <button onClick={() => setSideOpen(false)} className="text-gray-400 hover:text-white text-lg">✕</button>
                </div>
                <PlayerPanel
                  players={game.players}
                  turnIndex={game.turnIndex}
                  myPlayerId={myPlayerId}
                  hostId={game.hostId}
                  onKickPlayer={onKickPlayer}
                  gamePaused={isPaused}
                />
                <MoveLog moves={moveLog} />
              </motion.div>
            </>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
