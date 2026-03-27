const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const problemService = require('./problemService.js');

const app = express();
app.use(cors());

// Initialize problems in background
problemService.refreshDynamicProblems();

const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"]
  }
});

let queue = [];
const rooms = {};

function getRandomProblem(difficulty) {
  return problemService.getRandomProblem(difficulty);
}

function createRoom(players, roomIdPrefix = 'room') {
  const roomId = `${roomIdPrefix}_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`;
  players.forEach(p => p.join(roomId));

  const roomState = {
    id: roomId,
    players: players.map(p => ({
      id: p.id,
      username: p.username,
      completed: false,
      score: 0
    })),
    currentPhase: 'easy',
    problem: getRandomProblem('easy'),
    startTime: Date.now(),
    phaseIndex: 0,
    status: 'active',
    isSolo: players.length === 1
  };

  rooms[roomId] = roomState;
  io.to(roomId).emit('match_found', roomState);
  console.log(`Battle started in room: ${roomId} (Solo: ${roomState.isSolo})`);
  return roomState;
}

io.on('connection', (socket) => {
  console.log('User connected:', socket.id);

  socket.on('join_queue', (username) => {
    socket.username = username || `Player_${socket.id.substring(0, 4)}`;
    queue.push(socket);
    console.log(`${socket.username} joined the queue.`);

    if (queue.length >= 2) {
      const player1 = queue.shift();
      const player2 = queue.shift();
      createRoom([player1, player2]);
    }
  });

  socket.on('join_solo', (username) => {
    socket.username = username || `Player_${socket.id.substring(0, 4)}`;
    console.log(`${socket.username} started a solo battle.`);
    createRoom([socket], 'solo');
  });

  socket.on('mark_completed', ({ roomId }) => {
    const room = rooms[roomId];
    if (!room) return;

    const player = room.players.find(p => p.id === socket.id);
    if (player && !player.completed) {
      player.completed = true;
      player.score += (3 - room.phaseIndex) * 100; // Simplified scoring: Easy 300, Med 200, Hard 100 (inverse for demonstration) or just fixed?
      // Let's do: Easy 10, Medium 20, Hard 30
      const scores = { 'easy': 100, 'medium': 200, 'hard': 300 };
      player.score = scores[room.currentPhase] || 0;

      io.to(roomId).emit('player_completed', {
        username: player.username,
        scores: room.players.map(p => ({ username: p.username, score: p.score, completed: p.completed }))
      });

      // Check if both players completed or time to move on
      const allCompleted = room.players.every(p => p.completed);
      if (allCompleted) {
        advancePhase(roomId);
      }
    }
  });

  socket.on('disconnect', () => {
    console.log('User disconnected:', socket.id);
    queue = queue.filter(s => s.id !== socket.id);
    // Handle room cleanup if needed
  });
});

function advancePhase(roomId) {
  const room = rooms[roomId];
  if (!room) return;

  const phases = ['easy', 'medium', 'hard'];
  room.phaseIndex++;

  if (room.phaseIndex < phases.length) {
    room.currentPhase = phases[room.phaseIndex];
    room.problem = getRandomProblem(room.currentPhase);
    room.players.forEach(p => p.completed = false);
    room.startTime = Date.now();

    io.to(roomId).emit('next_phase', room);
  } else {
    room.status = 'finished';
    const winner = room.players.reduce((prev, current) => (prev.score > current.score) ? prev : current);
    io.to(roomId).emit('battle_finished', {
      players: room.players,
      winner: winner.username,
      championsPoints: 50 // Winner gets 50 CP
    });
    delete rooms[roomId];
  }
}

const PORT = 3001;
server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
