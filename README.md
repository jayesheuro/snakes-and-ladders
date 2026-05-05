# 🐍🎲 Snakes & Ladders — Multiplayer

A real-time multiplayer Snakes & Ladders game playable over a local network (LAN). Supports 2–4 players, animated token movement, SVG snake and ladder graphics, and resilient reconnection handling.

![Game Preview](https://img.shields.io/badge/status-playable-brightgreen) ![Node](https://img.shields.io/badge/node-22.x-blue) ![React](https://img.shields.io/badge/react-18-61dafb)

---

## Features

- **2–4 player multiplayer** over LAN via a 4-character Game ID (e.g. `A3KX`)
- **Real-time sync** using WebSockets (Socket.IO) — dice rolls, token moves, and turn changes are instant across all devices
- **Turn enforcement** — only the active player's Roll button is enabled; the server rejects out-of-turn rolls
- **Animated tokens** — pieces hop one square at a time, then slide along snakes and ladders
- **SVG snake & ladder graphics** — full visual paths drawn from start square to end square on the board
- **Disconnection handling** — game pauses when a player drops; resumes automatically when they reconnect
- **Host kick** — the host can remove an offline player to continue the game with remaining players
- **Session persistence** — Game ID and Player ID are saved in `localStorage`; refreshing the page reconnects you automatically
- **Dark theme UI** built with Tailwind CSS and Framer Motion animations

---

## Tech Stack

| Layer       | Technology                                  |
| ----------- | ------------------------------------------- |
| Frontend    | React 18, Vite, Tailwind CSS, Framer Motion |
| Realtime    | Socket.IO (WebSocket-only transport)        |
| Backend     | Node.js, Express, Socket.IO server          |
| Persistence | `db.json` (file-based, crash-safe write)    |

---

## Getting Started

### Prerequisites

- [Node.js](https://nodejs.org/) v18 or higher
- npm v9 or higher

### Install & Run

```bash
# Clone the repo
git clone https://github.com/jayesheuro/snakes-and-ladders.git
cd snakes-and-ladders

# Install root dependencies (concurrently)
npm install

# Install backend and frontend dependencies
npm install --prefix backend
npm install --prefix frontend

# Start both servers with one command
npm run dev
```

Then open **http://localhost:5173** in your browser.

### Playing on LAN

When you run `npm run dev`, Vite prints your local network address:

```
[frontend]   ➜  Network: http://192.168.1.x:5173/
```

Share that URL with other devices on the same Wi-Fi network. They open it in a browser and join using the Game ID shown in the lobby.

---

## How to Play

1. **Create** — Enter your name and click _Create Game_. A 4-character Game ID is generated.
2. **Share** — Give the Game ID to other players on your network.
3. **Join** — Other players enter the Game ID and their name on the Join tab.
4. **Start** — The host clicks _Start Game_ once at least 2 players are in the lobby (max 4).
5. **Roll** — On your turn, click _Roll Dice_. Your token hops across the board in real time.
6. **Snakes** 🐍 — Land on a snake's head and slide down to its tail.
7. **Ladders** 🪜 — Land on a ladder's base and climb up to its top.
8. **Win** — First player to land **exactly** on square 100 wins. Overshooting keeps you in place.

### Reconnecting

If you lose connection mid-game, the game pauses for all players. You can reconnect two ways:

- **Automatic** — just refresh the page. Your session is restored from `localStorage`.
- **Manual** — use the _Reconnect_ tab on the home screen and enter your Game ID + Player ID.

The host can **kick** an offline player (via the Players panel) to resume the game without them. Kicked players cannot rejoin.

---

## Project Structure

```
snake-and-ladders/
├── backend/
│   ├── src/
│   │   ├── index.js          # Express + Socket.IO server, all game events
│   │   ├── gameLogic.js      # Dice rolling, movement, win detection
│   │   ├── db.js             # Crash-safe file persistence (db.json)
│   │   ├── gameIdGenerator.js
│   │   └── constants.js      # Snake/ladder positions, player colors
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── App.jsx           # Root component, socket lifecycle, screen routing
│   │   ├── socket.js         # Socket.IO singleton (WebSocket-only)
│   │   ├── constants.js      # Board layout helpers, snake/ladder maps
│   │   └── components/
│   │       ├── Board.jsx         # 10×10 grid + SVG overlay + animated tokens
│   │       ├── GameScreen.jsx    # Main game layout (board + dice + side panel)
│   │       ├── LandingScreen.jsx # Create / Join / Reconnect tabs
│   │       ├── LobbyScreen.jsx   # Waiting room
│   │       ├── GameOverScreen.jsx
│   │       ├── PlayerPanel.jsx   # Player list, turn indicator, kick button
│   │       ├── Dice.jsx          # Animated dice face
│   │       ├── MoveLog.jsx       # Collapsible move history
│   │       └── Toast.jsx         # Notification toasts
│   └── package.json
└── package.json              # Root: runs both with `npm run dev`
```

---

## Board Layout

Classic 10×10 boustrophedon board — squares 1–100, bottom-left to top-right, alternating direction each row.

### Snakes 🐍

| Head | Tail |
| ---- | ---- |
| 99   | 7    |
| 95   | 75   |
| 92   | 88   |
| 89   | 68   |
| 74   | 53   |
| 64   | 60   |
| 62   | 19   |
| 49   | 11   |
| 46   | 25   |
| 16   | 6    |

### Ladders 🪜

| Base | Top |
| ---- | --- |
| 2    | 38  |
| 7    | 14  |
| 8    | 31  |
| 15   | 26  |
| 21   | 42  |
| 28   | 84  |
| 36   | 44  |
| 51   | 67  |
| 71   | 91  |
| 78   | 98  |
| 87   | 94  |

---

## Socket Events Reference

| Event                | Direction       | Description                                      |
| -------------------- | --------------- | ------------------------------------------------ |
| `createGame`         | Client → Server | Create a new game, returns `gameId` + `playerId` |
| `joinGame`           | Client → Server | Join an existing game by ID                      |
| `reconnectGame`      | Client → Server | Re-register socket after reconnect               |
| `startGame`          | Client → Server | Host starts the game                             |
| `rollDice`           | Client → Server | Active player rolls                              |
| `kickPlayer`         | Client → Server | Host removes an offline player                   |
| `gameStarted`        | Server → All    | Game has begun, includes full game state         |
| `playerJoined`       | Server → Others | New player joined the lobby                      |
| `diceRolled`         | Server → All    | Move result with dice value and positions        |
| `playerDisconnected` | Server → All    | Player went offline, game paused                 |
| `playerReconnected`  | Server → All    | Player came back online                          |
| `gameResumed`        | Server → All    | All players reconnected, game continues          |
| `playerKicked`       | Server → All    | Host removed a player                            |
| `kicked`             | Server → Target | You were removed from the game                   |
| `gameOver`           | Server → All    | A player won                                     |

---

## License

MIT
