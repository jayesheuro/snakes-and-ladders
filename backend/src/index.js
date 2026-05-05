const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');

const { getGame, saveGame, getAllGames } = require('./db');
const { generateGameId } = require('./gameIdGenerator');
const { processDiceRoll, getNextActiveTurnIndex } = require('./gameLogic');
const { PLAYER_COLORS, MAX_PLAYERS, MIN_PLAYERS_TO_START } = require('./constants');

const PORT = process.env.PORT || 3001;

const app = express();
app.use(cors());
app.use(express.json());

const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: '*', methods: ['GET', 'POST'] },
  // Websocket-only: no polling transport, no upgrade cycle.
  // This eliminates the polling→websocket disconnect that was wiping socketPlayerMap.
  transports: ['websocket'],
  pingTimeout: 20000,
  pingInterval: 10000,
});

// socketPlayerMap[socketId] = { gameId, playerId }
const socketPlayerMap = {};

// Grace-period timers: when a socket disconnects we wait before marking the
// player offline, in case they immediately reconnect (transport upgrade, refresh).
// disconnectTimers[playerId] = timeoutHandle
const disconnectTimers = {};
const DISCONNECT_GRACE_MS = 8000; // 8 seconds before treating as a real disconnect

// ─── Helpers ──────────────────────────────────────────────────────────────────

function sanitizeGame(game) {
  return {
    ...game,
    players: game.players.map((p) => ({
      id: p.id,
      name: p.name,
      position: p.position,
      color: p.color,
      connected: p.connected,
      kicked: p.kicked,
    })),
  };
}

function generatePlayerId() {
  return `p_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

function findSocketByPlayerId(playerId) {
  for (const [socketId, session] of Object.entries(socketPlayerMap)) {
    if (session.playerId === playerId) return socketId;
  }
  return null;
}

// ─── REST ─────────────────────────────────────────────────────────────────────
app.get('/health', (_req, res) => res.json({ status: 'ok' }));

// ─── Socket.IO ────────────────────────────────────────────────────────────────
io.on('connection', (socket) => {
  console.log(`[connect] ${socket.id}`);

  // ── CREATE GAME ─────────────────────────────────────────────────────────────
  socket.on('createGame', ({ playerName }, callback) => {
    try {
      if (!playerName?.trim()) return callback({ error: 'Player name is required.' });

      const existingIds = new Set(Object.keys(getAllGames()));
      const gameId = generateGameId(existingIds);
      const playerId = generatePlayerId();

      const game = {
        gameId,
        hostId: playerId,
        status: 'waiting',
        turnIndex: 0,
        winnerId: null,
        players: [{
          id: playerId,
          name: playerName.trim().slice(0, 20),
          position: 0,
          color: PLAYER_COLORS[0],
          connected: true,
          kicked: false,
        }],
      };

      saveGame(gameId, game);
      socketPlayerMap[socket.id] = { gameId, playerId };
      socket.join(gameId);

      console.log(`[createGame] ${gameId} by ${playerName} (${playerId})`);
      callback({ gameId, playerId, game: sanitizeGame(game) });
    } catch (err) {
      console.error('[createGame error]', err);
      callback({ error: 'Failed to create game.' });
    }
  });

  // ── JOIN GAME ────────────────────────────────────────────────────────────────
  socket.on('joinGame', ({ gameId, playerName }, callback) => {
    try {
      if (!playerName?.trim()) return callback({ error: 'Player name is required.' });
      if (!gameId?.trim()) return callback({ error: 'Game ID is required.' });

      const normalizedId = gameId.trim().toUpperCase();
      const game = getGame(normalizedId);

      if (!game) return callback({ error: 'Game not found. Check the Game ID.' });
      if (game.status !== 'waiting') return callback({ error: 'Game has already started.' });
      if (game.players.length >= MAX_PLAYERS) return callback({ error: 'Game is full (max 4 players).' });

      const playerId = generatePlayerId();
      game.players.push({
        id: playerId,
        name: playerName.trim().slice(0, 20),
        position: 0,
        color: PLAYER_COLORS[game.players.length],
        connected: true,
        kicked: false,
      });

      saveGame(normalizedId, game);
      socketPlayerMap[socket.id] = { gameId: normalizedId, playerId };
      socket.join(normalizedId);

      console.log(`[joinGame] ${normalizedId} by ${playerName} (${playerId})`);

      // Notify the host and other players (not the joiner themselves)
      socket.to(normalizedId).emit('playerJoined', {
        playerName: playerName.trim(),
        game: sanitizeGame(game),
      });

      callback({ gameId: normalizedId, playerId, game: sanitizeGame(game) });
    } catch (err) {
      console.error('[joinGame error]', err);
      callback({ error: 'Failed to join game.' });
    }
  });

  // ── RECONNECT ────────────────────────────────────────────────────────────────
  socket.on('reconnectGame', ({ gameId, playerId, silent }, callback) => {
    try {
      if (!gameId || !playerId) return callback({ error: 'gameId and playerId are required.' });

      const normalizedId = gameId.trim().toUpperCase();
      const game = getGame(normalizedId);

      if (!game) return callback({ error: 'Game not found.' });

      const playerIndex = game.players.findIndex((p) => p.id === playerId);
      if (playerIndex === -1) return callback({ error: 'Player not found in this game.' });

      const player = game.players[playerIndex];
      if (player.kicked) return callback({ error: 'You have been removed from this game.' });

      // Cancel any pending disconnect timer for this player
      if (disconnectTimers[playerId]) {
        clearTimeout(disconnectTimers[playerId]);
        delete disconnectTimers[playerId];
      }

      const wasOffline = !game.players[playerIndex].connected;

      game.players[playerIndex].connected = true;
      saveGame(normalizedId, game);

      socketPlayerMap[socket.id] = { gameId: normalizedId, playerId };
      socket.join(normalizedId);

      console.log(`[reconnect] ${player.name} → ${normalizedId}${silent ? ' (silent)' : ''}`);

      // Only broadcast if this is a real reconnect after being marked offline
      if (!silent && wasOffline) {
        socket.to(normalizedId).emit('playerReconnected', {
          playerId,
          playerName: player.name,
          game: sanitizeGame(game),
        });
      }

      // Resume if game was paused and everyone is back
      if (game.status === 'paused') {
        const allConnected = game.players.filter((p) => !p.kicked).every((p) => p.connected);
        if (allConnected) {
          game.status = 'playing';
          saveGame(normalizedId, game);
          io.to(normalizedId).emit('gameResumed', { game: sanitizeGame(game) });
        }
      }

      callback({ game: sanitizeGame(game) });
    } catch (err) {
      console.error('[reconnect error]', err);
      callback({ error: 'Reconnection failed.' });
    }
  });

  // ── START GAME ───────────────────────────────────────────────────────────────
  socket.on('startGame', (_, callback) => {
    try {
      const session = socketPlayerMap[socket.id];
      if (!session) {
        console.warn(`[startGame] socket ${socket.id} not in map (${Object.keys(socketPlayerMap).length} entries)`);
        return callback?.({ error: 'Not in a game. Please refresh and reconnect.' });
      }

      const { gameId, playerId } = session;
      const game = getGame(gameId);

      if (!game) return callback?.({ error: 'Game not found.' });
      if (game.hostId !== playerId) return callback?.({ error: 'Only the host can start the game.' });
      if (game.status !== 'waiting') return callback?.({ error: 'Game already started.' });
      if (game.players.length < MIN_PLAYERS_TO_START) {
        return callback?.({ error: `Need at least ${MIN_PLAYERS_TO_START} players to start.` });
      }

      game.status = 'playing';
      game.turnIndex = 0;
      saveGame(gameId, game);

      console.log(`[startGame] ${gameId}`);
      io.to(gameId).emit('gameStarted', { game: sanitizeGame(game) });
      callback?.({ success: true });
    } catch (err) {
      console.error('[startGame error]', err);
      callback?.({ error: 'Failed to start game.' });
    }
  });

  // ── ROLL DICE ────────────────────────────────────────────────────────────────
  socket.on('rollDice', (_, callback) => {
    try {
      const session = socketPlayerMap[socket.id];
      if (!session) return callback?.({ error: 'Not in a game.' });

      const { gameId, playerId } = session;
      const game = getGame(gameId);

      if (!game) return callback?.({ error: 'Game not found.' });
      if (game.status !== 'playing') return callback?.({ error: 'Game is not active.' });

      const currentPlayer = game.players[game.turnIndex];
      if (currentPlayer.id !== playerId) return callback?.({ error: 'Not your turn.' });

      const { game: updatedGame, moveResult } = processDiceRoll(game);
      saveGame(gameId, updatedGame);

      console.log(`[rollDice] ${gameId} | ${moveResult.playerName} rolled ${moveResult.diceValue} → ${moveResult.finalPosition}`);

      io.to(gameId).emit('diceRolled', { moveResult, game: sanitizeGame(updatedGame) });

      if (updatedGame.status === 'finished') {
        io.to(gameId).emit('gameOver', {
          winnerId: updatedGame.winnerId,
          winnerName: moveResult.playerName,
          game: sanitizeGame(updatedGame),
        });
      }

      callback?.({ success: true });
    } catch (err) {
      console.error('[rollDice error]', err);
      callback?.({ error: 'Failed to roll dice.' });
    }
  });

  // ── KICK PLAYER ──────────────────────────────────────────────────────────────
  socket.on('kickPlayer', ({ targetPlayerId }, callback) => {
    try {
      const session = socketPlayerMap[socket.id];
      if (!session) return callback?.({ error: 'Not in a game.' });

      const { gameId, playerId } = session;
      const game = getGame(gameId);

      if (!game) return callback?.({ error: 'Game not found.' });
      if (game.hostId !== playerId) return callback?.({ error: 'Only the host can kick players.' });
      if (targetPlayerId === playerId) return callback?.({ error: 'Host cannot kick themselves.' });

      const targetIndex = game.players.findIndex((p) => p.id === targetPlayerId);
      if (targetIndex === -1) return callback?.({ error: 'Player not found.' });

      const targetPlayer = game.players[targetIndex];
      if (targetPlayer.kicked) return callback?.({ error: 'Player already removed.' });

      // Cancel any pending disconnect timer
      if (disconnectTimers[targetPlayerId]) {
        clearTimeout(disconnectTimers[targetPlayerId]);
        delete disconnectTimers[targetPlayerId];
      }

      game.players[targetIndex].kicked = true;
      game.players[targetIndex].connected = false;

      if (game.turnIndex === targetIndex && game.status === 'playing') {
        game.turnIndex = getNextActiveTurnIndex(game);
      }

      const activePlayers = game.players.filter((p) => !p.kicked);

      if (activePlayers.length === 1 && game.status !== 'finished') {
        game.status = 'finished';
        game.winnerId = activePlayers[0].id;
        saveGame(gameId, game);
        io.to(gameId).emit('gameOver', {
          winnerId: activePlayers[0].id,
          winnerName: activePlayers[0].name,
          reason: 'last_player',
          game: sanitizeGame(game),
        });
      } else {
        if (game.status === 'paused') {
          const allConnected = activePlayers.every((p) => p.connected);
          if (allConnected) {
            game.status = 'playing';
            io.to(gameId).emit('gameResumed', { game: sanitizeGame(game) });
          }
        }
        saveGame(gameId, game);
      }

      console.log(`[kickPlayer] ${targetPlayer.name} kicked from ${gameId}`);

      const kickedSocketId = findSocketByPlayerId(targetPlayerId);
      if (kickedSocketId) {
        io.to(kickedSocketId).emit('kicked', { message: 'You have been removed from the game by the host.' });
        const kickedSocket = io.sockets.sockets.get(kickedSocketId);
        if (kickedSocket) kickedSocket.leave(gameId);
        delete socketPlayerMap[kickedSocketId];
      }

      io.to(gameId).emit('playerKicked', {
        playerId: targetPlayerId,
        playerName: targetPlayer.name,
        game: sanitizeGame(game),
      });

      callback?.({ success: true });
    } catch (err) {
      console.error('[kickPlayer error]', err);
      callback?.({ error: 'Failed to kick player.' });
    }
  });

  // ── DISCONNECT ───────────────────────────────────────────────────────────────
  socket.on('disconnect', (reason) => {
    const session = socketPlayerMap[socket.id];
    if (!session) return;

    const { gameId, playerId } = session;
    delete socketPlayerMap[socket.id];

    console.log(`[disconnect] socket ${socket.id} reason=${reason} — starting grace timer for playerId=${playerId}`);

    // Use a grace period before treating this as a real disconnect.
    // This absorbs transport upgrades (polling→websocket) and instant refreshes
    // which fire disconnect then immediately reconnect.
    disconnectTimers[playerId] = setTimeout(() => {
      delete disconnectTimers[playerId];

      const game = getGame(gameId);
      if (!game) return;

      const playerIndex = game.players.findIndex((p) => p.id === playerId);
      if (playerIndex === -1) return;

      const player = game.players[playerIndex];
      if (player.kicked) return;

      // Check if the player reconnected with a new socket during the grace period
      const currentSocketId = findSocketByPlayerId(playerId);
      if (currentSocketId) {
        console.log(`[disconnect] ${player.name} reconnected during grace period — ignoring`);
        return;
      }

      // Player is genuinely offline
      game.players[playerIndex].connected = false;
      console.log(`[disconnect] ${player.name} confirmed offline in ${gameId}`);

      if (game.status === 'playing') {
        game.status = 'paused';
      }

      saveGame(gameId, game);

      io.to(gameId).emit('playerDisconnected', {
        playerId,
        playerName: player.name,
        game: sanitizeGame(game),
      });
    }, DISCONNECT_GRACE_MS);
  });
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`Snake & Ladders backend running on http://0.0.0.0:${PORT}`);
});
