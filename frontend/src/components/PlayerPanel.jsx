import React from 'react';
import { motion } from 'framer-motion';

export default function PlayerPanel({ players, turnIndex, myPlayerId, hostId, onKickPlayer, gamePaused }) {
  const activePlayers = players.filter((p) => !p.kicked);
  const currentTurnPlayer = activePlayers.length > 0 ? players[turnIndex] : null;

  return (
    <div className="flex flex-col gap-2">
      <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1">Players</h3>
      {players.map((player, idx) => {
        const isMyTurn = !player.kicked && players[turnIndex]?.id === player.id;
        const isMe = player.id === myPlayerId;
        const isHost = player.id === hostId;
        const canKick = myPlayerId === hostId && !isMe && !player.kicked && !player.connected;

        return (
          <motion.div
            key={player.id}
            animate={isMyTurn && !gamePaused ? { scale: [1, 1.02, 1] } : {}}
            transition={{ repeat: Infinity, duration: 2 }}
            className={`flex items-center gap-3 rounded-xl px-3 py-2.5 border transition-all ${
              player.kicked
                ? 'opacity-30 bg-gray-900 border-gray-800'
                : isMyTurn && !gamePaused
                ? 'bg-indigo-950 border-indigo-600 shadow-lg shadow-indigo-900/30'
                : 'bg-gray-800 border-gray-700'
            }`}
          >
            {/* Color dot */}
            <div
              className="w-3 h-3 rounded-full flex-shrink-0 ring-2 ring-offset-1 ring-offset-gray-900"
              style={{
                backgroundColor: player.color,
                ringColor: player.color,
                opacity: player.kicked ? 0.4 : 1,
              }}
            />

            {/* Name + badges */}
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className={`text-sm font-semibold truncate ${player.kicked ? 'line-through text-gray-500' : 'text-white'}`}>
                  {player.name}
                </span>
                {isMe && (
                  <span className="text-[10px] bg-gray-700 text-gray-300 px-1.5 py-0.5 rounded-full">You</span>
                )}
                {isHost && (
                  <span className="text-[10px] bg-indigo-900 text-indigo-300 px-1.5 py-0.5 rounded-full">Host</span>
                )}
                {player.kicked && (
                  <span className="text-[10px] bg-red-900 text-red-400 px-1.5 py-0.5 rounded-full">Removed</span>
                )}
                {!player.kicked && !player.connected && (
                  <span className="text-[10px] bg-yellow-900 text-yellow-400 px-1.5 py-0.5 rounded-full animate-pulse">
                    Offline
                  </span>
                )}
              </div>
              <div className="text-xs text-gray-500 mt-0.5">
                {player.kicked ? 'Out of game' : `Square ${player.position}`}
              </div>
            </div>

            {/* Turn indicator */}
            {isMyTurn && !gamePaused && !player.kicked && (
              <span className="text-yellow-400 text-sm animate-bounce-slow">🎲</span>
            )}

            {/* Kick button (host only, for offline players) */}
            {canKick && (
              <button
                onClick={() => onKickPlayer(player.id)}
                className="text-xs bg-red-900 hover:bg-red-700 text-red-300 px-2 py-1 rounded-lg transition-all font-semibold"
                title="Remove player from game"
              >
                Kick
              </button>
            )}
          </motion.div>
        );
      })}
    </div>
  );
}
