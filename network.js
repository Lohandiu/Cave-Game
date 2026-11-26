let socket = null;
let myId = (() => {
  const saved = localStorage.getItem('caveGame.playerId');
  if (saved) return saved;
  const fresh = Math.random().toString(36).substr(2, 9);
  localStorage.setItem('caveGame.playerId', fresh);
  return fresh;
})();
let myName = "Игрок";
let _isHost = false;

export function setMyName(name) { myName = name; }
export function getMyId() { return myId; }
export function getMyName() { return myName; }
export function setAsHost() { _isHost = true; }
export function isHost() { return _isHost; }

let _onMessage = null;

export function connectToHost(ip, onMessage) {
  if (socket) socket.close();
  _onMessage = onMessage;
  socket = new WebSocket(`ws://${ip}:8080`);

  socket.onopen = () => {
    console.log("Подключено к серверу");
    socket.send(JSON.stringify({ type: 'join', id: myId, name: myName }));
  };
  socket.onmessage = (e) => {
    try {
      const msg = JSON.parse(e.data);
      if (_onMessage) _onMessage(msg);
    } catch (err) {}
  };
  socket.onclose = () => {
    console.warn('WS закрыт');
  };
}

export function send(data) {
  if (socket && socket.readyState === WebSocket.OPEN) {
    socket.send(JSON.stringify(data));
  }
}
export function isConnected() {
  return socket && socket.readyState === WebSocket.OPEN;
}

// Троттлинг позиции
const POS_INTERVAL_MS = 100;
let _lastPosSentAt = 0;
export function sendPlayerPos(x, y) {
  if (!isConnected()) return;
  const now = performance.now();
  if (now - _lastPosSentAt < POS_INTERVAL_MS) return;
  _lastPosSentAt = now;
  send({ type: 'move', tx: x, ty: y });
}