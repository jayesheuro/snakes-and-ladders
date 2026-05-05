import React, { useState, useEffect, useCallback, useRef } from 'react';
import socket from './socket';
import LandingScreen from './components/LandingScreen';
import LobbyScreen from './components/LobbyScreen';
import GameScreen from './components/GameScreen';
import GameOverScreen from './components/GameOverScreen';
import Toast from './components/Toast';

const STORAGE_KEY = 'snl_session';

function loadSession() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function saveSession(data) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

function clearSession() {
  localStorage.removeItem(STORAGE_KEY);
}

export default function App() {
  const [screen, setScreen] = useState('landing');
  const [gameState, setGameState] = useState(null);
  const [myPlayerId, setMyPlayerId] = useState(null);
  const [myGameId, setMyGameId] = useState(null);
  const [toasts, setToasts] = useState([]);
  const [lastMove, setLastMove] = useState(null);
  const [isConnected, setIsConnected] = useState(socket.connected);
  // Only show the "connecting" bar after a delay — avoids flashing during
  // the normal polling→websocket transport upgrade on page load.
  const [showConnecting, setShowConnecting] = useState(false);
  const connectingTimerRef = useRef(null);

  // Runs once per page load — guards against re-running session restore on
  // every internal socket reconnect (e.g. brief network blip).
  const hasAutoReconnected = useRef(false);

  const addToast = useCallback((message, type = 'info') => {
    const id = Date.now();
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), 4000);
  }, []);

  // Stable ref so the one-time connect handler ([] deps) can always call the
  // latest addToast without needing to be re-registered.
  const addToastRef = useRef(addToast);
  useEffect(() => { addToastRef.current = addToast; }, [addToast]);

  // ── Socket connection — runs exactly once on mount ────────────────────────
  useEffect(() => {
    // Socket connects automatically at module load time (see socket.js).
    // This effect just registers the connect/disconnect handlers.

    const handleConnect = () => {
      setIsConnected(true);
      setShowConnecting(false);
      if (connectingTimerRef.current) {
        clearTimeout(connectingTimerRef.current);
        connectingTimerRef.current = null;
      }

      const session = loadSession();
      if (!session?.gameId || !session?.playerId) {
        // No saved session — just mark as handled and move on
        hasAutoReconnected.current = true;
        return;
      }

      if (hasAutoReconnected.current) {
        // Socket reconnected with a new ID — silently re-register with the server
        // so socketPlayerMap stays current. Only do this if we're actually in a game.
        const session = loadSession();
        if (session?.gameId && session?.playerId) {
          socket.emit('reconnectGame', { gameId: session.gameId, playerId: session.playerId, silent: true }, (res) => {
            if (res.error) {
              clearSession();
              setScreen('landing');
              setGameState(null);
              setMyPlayerId(null);
              setMyGameId(null);
            } else {
              setGameState(res.game);
            }
          });
        }
        return;
      }

      // First connection after page load — full session restore with toast
      hasAutoReconnected.current = true;
      socket.emit('reconnectGame', { gameId: session.gameId, playerId: session.playerId }, (res) => {
        if (res.error) {
          clearSession();
        } else {
          setMyPlayerId(session.playerId);
          setMyGameId(session.gameId);
          setGameState(res.game);
          if (res.game.status === 'waiting') setScreen('lobby');
          else if (res.game.status === 'finished') setScreen('gameover');
          else setScreen('game');
          addToastRef.current('Reconnected to your game!', 'success');
        }
      });
    };

    const handleDisconnect = () => {
      setIsConnected(false);
      // Only show the bar after 3 seconds — transport upgrades reconnect instantly
      connectingTimerRef.current = setTimeout(() => setShowConnecting(true), 3000);
    };

    socket.on('connect', handleConnect);
    socket.on('disconnect', handleDisconnect);

    return () => {
      socket.off('connect', handleConnect);
      socket.off('disconnect', handleDisconnect);
      if (connectingTimerRef.current) clearTimeout(connectingTimerRef.current);
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // ── Game event listeners ──────────────────────────────────────────────────
  useEffect(() => {
    const onGameState = (game) => setGameState(game);

    const onPlayerJoined = ({ playerName, game }) => {
      setGameState(game);
      addToast(`${playerName} joined the game`, 'info');
    };

    const onGameStarted = ({ game }) => {
      setGameState(game);
      setScreen('game');
      addToast('Game started!', 'success');
    };

    const onDiceRolled = ({ moveResult, game }) => {
      setGameState(game);
      setLastMove(moveResult);
    };

    const onGameOver = ({ winnerName, game, reason }) => {
      setGameState(game);
      setScreen('gameover');
      addToast(
        reason === 'last_player'
          ? `${winnerName} wins — last player standing!`
          : `🎉 ${winnerName} wins!`,
        'success'
      );
    };

    const onPlayerDisconnected = ({ playerName, game }) => {
      setGameState(game);
      addToast(`${playerName} disconnected — game paused`, 'warning');
    };

    const onPlayerReconnected = ({ playerName, game }) => {
      setGameState(game);
      addToast(`${playerName} reconnected`, 'success');
    };

    const onGameResumed = ({ game }) => {
      setGameState(game);
      addToast('All players connected — game resumed!', 'success');
    };

    const onPlayerKicked = ({ playerName, game }) => {
      setGameState(game);
      addToast(`${playerName} was removed from the game`, 'warning');
    };

    const onKicked = ({ message }) => {
      clearSession();
      setScreen('landing');
      setGameState(null);
      setMyPlayerId(null);
      setMyGameId(null);
      addToast(message, 'error');
    };

    const onError = ({ message }) => addToast(message, 'error');

    socket.on('gameState', onGameState);
    socket.on('playerJoined', onPlayerJoined);
    socket.on('gameStarted', onGameStarted);
    socket.on('diceRolled', onDiceRolled);
    socket.on('gameOver', onGameOver);
    socket.on('playerDisconnected', onPlayerDisconnected);
    socket.on('playerReconnected', onPlayerReconnected);
    socket.on('gameResumed', onGameResumed);
    socket.on('playerKicked', onPlayerKicked);
    socket.on('kicked', onKicked);
    socket.on('error', onError);

    return () => {
      socket.off('gameState', onGameState);
      socket.off('playerJoined', onPlayerJoined);
      socket.off('gameStarted', onGameStarted);
      socket.off('diceRolled', onDiceRolled);
      socket.off('gameOver', onGameOver);
      socket.off('playerDisconnected', onPlayerDisconnected);
      socket.off('playerReconnected', onPlayerReconnected);
      socket.off('gameResumed', onGameResumed);
      socket.off('playerKicked', onPlayerKicked);
      socket.off('kicked', onKicked);
      socket.off('error', onError);
    };
  }, [addToast]);

  // ── Handlers ──────────────────────────────────────────────────────────────

  const handleCreateGame = useCallback((playerName) => {
    socket.emit('createGame', { playerName }, (res) => {
      if (res.error) { addToast(res.error, 'error'); return; }
      setMyPlayerId(res.playerId);
      setMyGameId(res.gameId);
      setGameState(res.game);
      saveSession({ gameId: res.gameId, playerId: res.playerId });
      setScreen('lobby');
    });
  }, [addToast]);

  const handleJoinGame = useCallback((playerName, gameId) => {
    socket.emit('joinGame', { playerName, gameId }, (res) => {
      if (res.error) { addToast(res.error, 'error'); return; }
      setMyPlayerId(res.playerId);
      setMyGameId(res.gameId);
      setGameState(res.game);
      saveSession({ gameId: res.gameId, playerId: res.playerId });
      setScreen('lobby');
    });
  }, [addToast]);

  const handleManualReconnect = useCallback((gameId, playerId) => {
    socket.emit('reconnectGame', { gameId, playerId }, (res) => {
      if (res.error) { addToast(res.error, 'error'); return; }
      setMyPlayerId(playerId);
      setMyGameId(gameId);
      setGameState(res.game);
      saveSession({ gameId, playerId });
      if (res.game.status === 'waiting') setScreen('lobby');
      else if (res.game.status === 'finished') setScreen('gameover');
      else setScreen('game');
      addToast('Reconnected!', 'success');
    });
  }, [addToast]);

  const handleStartGame = useCallback(() => {
    socket.emit('startGame', {}, (res) => {
      if (res?.error) addToast(res.error, 'error');
    });
  }, [addToast]);

  const handleRollDice = useCallback(() => {
    socket.emit('rollDice', {}, (res) => {
      if (res?.error) addToast(res.error, 'error');
    });
  }, [addToast]);

  const handleKickPlayer = useCallback((targetPlayerId) => {
    socket.emit('kickPlayer', { targetPlayerId }, (res) => {
      if (res?.error) addToast(res.error, 'error');
    });
  }, [addToast]);

  const handleLeaveGame = useCallback(() => {
    clearSession();
    setScreen('landing');
    setGameState(null);
    setMyPlayerId(null);
    setMyGameId(null);
    setLastMove(null);
    hasAutoReconnected.current = false;
    // Don't disconnect the socket — it's a page-level singleton.
    // Just reset state so the next createGame/joinGame starts fresh.
  }, []);

  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-gray-950">
      {showConnecting && (
        <div className="fixed top-0 left-0 right-0 z-50 bg-red-600 text-white text-center text-sm py-1 font-medium">
          Connecting to server…
        </div>
      )}

      {screen === 'landing' && (
        <LandingScreen
          onCreateGame={handleCreateGame}
          onJoinGame={handleJoinGame}
          onReconnect={handleManualReconnect}
        />
      )}
      {screen === 'lobby' && gameState && (
        <LobbyScreen
          game={gameState}
          myPlayerId={myPlayerId}
          onStartGame={handleStartGame}
          onLeave={handleLeaveGame}
        />
      )}
      {screen === 'game' && gameState && (
        <GameScreen
          game={gameState}
          myPlayerId={myPlayerId}
          lastMove={lastMove}
          onRollDice={handleRollDice}
          onKickPlayer={handleKickPlayer}
          onLeave={handleLeaveGame}
        />
      )}
      {screen === 'gameover' && gameState && (
        <GameOverScreen
          game={gameState}
          myPlayerId={myPlayerId}
          onPlayAgain={handleLeaveGame}
        />
      )}

      <div className="fixed bottom-4 right-4 flex flex-col gap-2 z-50">
        {toasts.map((t) => (
          <Toast key={t.id} message={t.message} type={t.type} />
        ))}
      </div>
    </div>
  );
}
