import React from 'react';
import { motion } from 'framer-motion';

export default function GameOverScreen({ game, myPlayerId, onPlayAgain }) {
  const winner = game.players.find((p) => p.id === game.winnerId);
  const iWon = game.winnerId === myPlayerId;

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-gray-950 px-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.8 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ type: 'spring', stiffness: 200, damping: 18 }}
        className="bg-gray-900 border border-gray-800 rounded-2xl shadow-2xl w-full max-w-md p-8 text-center"
      >
        <motion.div
          animate={{ rotate: [0, -10, 10, -10, 10, 0] }}
          transition={{ delay: 0.3, duration: 0.8 }}
          className="text-6xl mb-4"
        >
          {iWon ? '🏆' : '🎮'}
        </motion.div>

        <h2 className="text-3xl font-extrabold text-white mb-2">
          {iWon ? 'You Won!' : 'Game Over'}
        </h2>

        {winner && (
          <div className="flex items-center justify-center gap-2 mb-6">
            <div
              className="w-4 h-4 rounded-full"
              style={{ backgroundColor: winner.color }}
            />
            <span className="text-gray-300 text-lg font-semibold">{winner.name} wins!</span>
          </div>
        )}

        {/* Final standings */}
        <div className="bg-gray-800 rounded-xl p-4 mb-6 text-left">
          <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">Final Standings</h3>
          {game.players
            .filter((p) => !p.kicked)
            .sort((a, b) => b.position - a.position)
            .map((player, idx) => (
              <div key={player.id} className="flex items-center gap-3 py-1.5">
                <span className="text-gray-500 text-sm w-5">{idx + 1}.</span>
                <div
                  className="w-3 h-3 rounded-full flex-shrink-0"
                  style={{ backgroundColor: player.color }}
                />
                <span className={`text-sm font-medium flex-1 ${player.id === game.winnerId ? 'text-yellow-300' : 'text-gray-300'}`}>
                  {player.name}
                  {player.id === myPlayerId && <span className="text-gray-500 ml-1">(You)</span>}
                </span>
                <span className="text-xs text-gray-500">Square {player.position}</span>
                {player.id === game.winnerId && <span className="text-yellow-400">👑</span>}
              </div>
            ))}
        </div>

        <button
          onClick={onPlayAgain}
          className="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-bold py-3 rounded-xl transition-all"
        >
          Back to Home
        </button>
      </motion.div>
    </div>
  );
}
