import React from 'react';
import { motion } from 'framer-motion';

export default function LobbyScreen({ game, myPlayerId, onStartGame, onLeave }) {
  const isHost = game.hostId === myPlayerId;
  const canStart = game.players.length >= 2;

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-gray-950 px-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="bg-gray-900 border border-gray-800 rounded-2xl shadow-2xl w-full max-w-md p-6"
      >
        {/* Header */}
        <div className="text-center mb-6">
          <div className="text-4xl mb-2">🎮</div>
          <h2 className="text-2xl font-bold text-white">Game Lobby</h2>
          <div className="mt-2 flex items-center justify-center gap-2">
            <span className="text-gray-400 text-sm">Game ID:</span>
            <span className="font-mono font-bold text-indigo-400 text-xl tracking-widest bg-gray-800 px-3 py-1 rounded-lg">
              {game.gameId}
            </span>
          </div>
          <p className="text-gray-500 text-xs mt-1">Share this code with friends on your LAN</p>
        </div>

        {/* Players list */}
        <div className="mb-6">
          <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">
            Players ({game.players.length}/4)
          </h3>
          <div className="flex flex-col gap-2">
            {game.players.map((player) => (
              <motion.div
                key={player.id}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                className="flex items-center gap-3 bg-gray-800 rounded-xl px-4 py-3"
              >
                <div
                  className="w-4 h-4 rounded-full flex-shrink-0"
                  style={{ backgroundColor: player.color }}
                />
                <span className="text-white font-medium flex-1">{player.name}</span>
                {player.id === game.hostId && (
                  <span className="text-xs bg-indigo-900 text-indigo-300 px-2 py-0.5 rounded-full font-semibold">
                    Host
                  </span>
                )}
                {player.id === myPlayerId && (
                  <span className="text-xs bg-gray-700 text-gray-300 px-2 py-0.5 rounded-full">
                    You
                  </span>
                )}
              </motion.div>
            ))}
          </div>

          {game.players.length < 4 && (
            <p className="text-gray-600 text-xs text-center mt-3">
              Waiting for players… ({4 - game.players.length} slot{4 - game.players.length !== 1 ? 's' : ''} remaining)
            </p>
          )}
        </div>

        {/* Actions */}
        <div className="flex flex-col gap-3">
          {isHost ? (
            <button
              onClick={onStartGame}
              disabled={!canStart}
              className="w-full bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 disabled:cursor-not-allowed text-white font-bold py-3 rounded-xl transition-all"
            >
              {canStart ? 'Start Game' : 'Waiting for more players…'}
            </button>
          ) : (
            <div className="text-center text-gray-400 text-sm py-3 bg-gray-800 rounded-xl">
              Waiting for host to start the game…
            </div>
          )}
          <button
            onClick={onLeave}
            className="w-full bg-gray-800 hover:bg-gray-700 text-gray-300 font-semibold py-2.5 rounded-xl transition-all text-sm"
          >
            Leave Lobby
          </button>
        </div>
      </motion.div>
    </div>
  );
}
