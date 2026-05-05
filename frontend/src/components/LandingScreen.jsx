import React, { useState } from 'react';
import { motion } from 'framer-motion';

export default function LandingScreen({ onCreateGame, onJoinGame, onReconnect }) {
  const [tab, setTab] = useState('create'); // create | join | reconnect
  const [playerName, setPlayerName] = useState('');
  const [gameId, setGameId] = useState('');
  const [reconnectGameId, setReconnectGameId] = useState('');
  const [reconnectPlayerId, setReconnectPlayerId] = useState('');

  const handleCreate = (e) => {
    e.preventDefault();
    if (!playerName.trim()) return;
    onCreateGame(playerName.trim());
  };

  const handleJoin = (e) => {
    e.preventDefault();
    if (!playerName.trim() || !gameId.trim()) return;
    onJoinGame(playerName.trim(), gameId.trim().toUpperCase());
  };

  const handleReconnect = (e) => {
    e.preventDefault();
    if (!reconnectGameId.trim() || !reconnectPlayerId.trim()) return;
    onReconnect(reconnectGameId.trim().toUpperCase(), reconnectPlayerId.trim());
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-gray-950 px-4">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="text-center mb-10"
      >
        <div className="text-6xl mb-3">🐍🎲</div>
        <h1 className="text-4xl font-extrabold text-white tracking-tight">Snakes & Ladders</h1>
        <p className="text-gray-400 mt-2 text-sm">Multiplayer · Up to 4 players · LAN</p>
      </motion.div>

      {/* Card */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.15 }}
        className="bg-gray-900 border border-gray-800 rounded-2xl shadow-2xl w-full max-w-md p-6"
      >
        {/* Tabs */}
        <div className="flex rounded-xl bg-gray-800 p-1 mb-6 gap-1">
          {['create', 'join', 'reconnect'].map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`flex-1 py-2 rounded-lg text-sm font-semibold transition-all capitalize ${
                tab === t
                  ? 'bg-indigo-600 text-white shadow'
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              {t === 'create' ? '🎮 Create' : t === 'join' ? '🔗 Join' : '🔄 Reconnect'}
            </button>
          ))}
        </div>

        {/* Create Game */}
        {tab === 'create' && (
          <form onSubmit={handleCreate} className="flex flex-col gap-4">
            <div>
              <label className="block text-xs font-semibold text-gray-400 mb-1 uppercase tracking-wider">
                Your Name
              </label>
              <input
                type="text"
                maxLength={20}
                placeholder="Enter your name"
                value={playerName}
                onChange={(e) => setPlayerName(e.target.value)}
                className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:border-indigo-500 transition"
              />
            </div>
            <button
              type="submit"
              disabled={!playerName.trim()}
              className="w-full bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 disabled:cursor-not-allowed text-white font-bold py-3 rounded-lg transition-all"
            >
              Create Game
            </button>
          </form>
        )}

        {/* Join Game */}
        {tab === 'join' && (
          <form onSubmit={handleJoin} className="flex flex-col gap-4">
            <div>
              <label className="block text-xs font-semibold text-gray-400 mb-1 uppercase tracking-wider">
                Your Name
              </label>
              <input
                type="text"
                maxLength={20}
                placeholder="Enter your name"
                value={playerName}
                onChange={(e) => setPlayerName(e.target.value)}
                className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:border-indigo-500 transition"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-400 mb-1 uppercase tracking-wider">
                Game ID
              </label>
              <input
                type="text"
                maxLength={4}
                placeholder="e.g. A3KX"
                value={gameId}
                onChange={(e) => setGameId(e.target.value.toUpperCase())}
                className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:border-indigo-500 transition font-mono tracking-widest uppercase"
              />
            </div>
            <button
              type="submit"
              disabled={!playerName.trim() || !gameId.trim()}
              className="w-full bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 disabled:cursor-not-allowed text-white font-bold py-3 rounded-lg transition-all"
            >
              Join Game
            </button>
          </form>
        )}

        {/* Reconnect */}
        {tab === 'reconnect' && (
          <form onSubmit={handleReconnect} className="flex flex-col gap-4">
            <p className="text-xs text-gray-500 bg-gray-800 rounded-lg p-3">
              Use this if you were disconnected. Your Game ID and Player ID are needed to resume your session.
            </p>
            <div>
              <label className="block text-xs font-semibold text-gray-400 mb-1 uppercase tracking-wider">
                Game ID
              </label>
              <input
                type="text"
                maxLength={4}
                placeholder="e.g. A3KX"
                value={reconnectGameId}
                onChange={(e) => setReconnectGameId(e.target.value.toUpperCase())}
                className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:border-indigo-500 transition font-mono tracking-widest uppercase"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-400 mb-1 uppercase tracking-wider">
                Player ID
              </label>
              <input
                type="text"
                placeholder="Your player ID (from session)"
                value={reconnectPlayerId}
                onChange={(e) => setReconnectPlayerId(e.target.value)}
                className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:border-indigo-500 transition font-mono text-xs"
              />
            </div>
            <button
              type="submit"
              disabled={!reconnectGameId.trim() || !reconnectPlayerId.trim()}
              className="w-full bg-amber-600 hover:bg-amber-500 disabled:opacity-40 disabled:cursor-not-allowed text-white font-bold py-3 rounded-lg transition-all"
            >
              Reconnect
            </button>
          </form>
        )}
      </motion.div>

      <p className="text-gray-600 text-xs mt-6">Backend: localhost:3001</p>
    </div>
  );
}
