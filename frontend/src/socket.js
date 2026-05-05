import { io } from 'socket.io-client';

// Automatically use the host that served this page so it works on LAN too.
// When running locally, this resolves to localhost:3001.
// When another device on LAN opens the app, it resolves to the host machine's IP.
const BACKEND_URL = `http://${window.location.hostname}:3001`;

// Websocket-only — no polling, no upgrade cycle, no spurious disconnects.
// This is fine for LAN use. Both client and server must agree on this.
const socket = io(BACKEND_URL, {
  transports: ['websocket'],
  reconnection: true,
  reconnectionAttempts: Infinity,
  reconnectionDelay: 2000,
  reconnectionDelayMax: 10000,
});

export default socket;
