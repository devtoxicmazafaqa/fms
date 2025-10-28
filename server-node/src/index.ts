// Remove invalid ambient module declarations and use require with 'any' instead.

// Replace ES imports with CommonJS requires
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');

const app = express();
app.use(express.json());

app.post('/api/auth/login', (req: any, res: any) => {
  // ...existing code...
  res.json({ token: 'stub', user: { id: 1, username: 'admin', role: 'admin' } });
});

// ...existing code... define API-compatible routes as in .NET server ...

const server = http.createServer(app);
const io = new Server(server, { cors: { origin: '*' } });
io.on('connection', () => {
  /* ...existing code... */
});

server.listen(5001, () => console.log('Node API skeleton at :5001'));