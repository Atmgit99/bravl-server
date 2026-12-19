const { WebSocketServer } = require('ws');
const wss = new WebSocketServer({ port: process.env.PORT || 8080 });
const rooms = new Map();

wss.on('connection', ws => {ws._id = Math.random().toString(36).slice(2, 9);
  let room = null;
  ws.on('message', msg => {
    try {
      const data = JSON.parse(msg);
      if (data.t === 'join') {
        room = String(data.room || 'default').toLowerCase();
        if (!rooms.has(room)) rooms.set(room, new Set());
        rooms.get(room).add(ws);
        broadcast(room, { t: 'sys', msg: 'Игрок вошёл' }, ws);
      } else if (room && data.t === 'state') {
        broadcast(room, { ...data, id: ws._id }, ws);
      }
    } catch (e) {}
  });
  ws.on('close', () => {
    if (room && rooms.has(room)) {
      rooms.get(room).delete(ws);
      if (rooms.get(room).size === 0) rooms.delete(room);
    }
  });
});

function broadcast(room, data, except) {
  const set = rooms.get(room);
  if (!set) return;
  const str = JSON.stringify(data);
  for (const c of set) if (c !== except && c.readyState === 1) c.send(str);
}

console.log('WS server started on', process.env.PORT || 8080);
