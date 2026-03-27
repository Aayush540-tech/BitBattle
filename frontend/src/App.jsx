import React, { useState, useEffect, useRef } from 'react';
import io from 'socket.io-client';
import './App.css';

const socket = io('http://localhost:3001');

function App() {
  const [username, setUsername] = useState('');
  const [inQueue, setInQueue] = useState(false);
  const [room, setRoom] = useState(null);
  const [timeLeft, setTimeLeft] = useState(0);
  const [battleResult, setBattleResult] = useState(null);
  const [playersStatus, setPlayersStatus] = useState([]);

  useEffect(() => {
    socket.on('match_found', (data) => {
      setRoom(data);
      setInQueue(false);
      setPlayersStatus(data.players);
      startTimer(data.problem.timeLimit * 60);
    });

    socket.on('player_completed', (data) => {
      setPlayersStatus(data.scores);
    });

    socket.on('next_phase', (data) => {
      setRoom(data);
      setPlayersStatus(data.players);
      startTimer(data.problem.timeLimit * 60);
    });

    socket.on('battle_finished', (data) => {
      setBattleResult(data);
      setRoom(null);
    });

    return () => {
      socket.off('match_found');
      socket.off('player_completed');
      socket.off('next_phase');
      socket.off('battle_finished');
    };
  }, []);

  const timerRef = useRef(null);
  const startTimer = (seconds) => {
    if (timerRef.current) clearInterval(timerRef.current);
    setTimeLeft(seconds);
    timerRef.current = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 0) {
          clearInterval(timerRef.current);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  };

  const handleJoinQueue = () => {
    if (!username) return alert('Enter a username');
    socket.emit('join_queue', username);
    setInQueue(true);
  };

  const handleJoinSolo = () => {
    if (!username) return alert('Enter a username');
    socket.emit('join_solo', username);
  };

  const handleComplete = () => {
    socket.emit('mark_completed', { roomId: room.id });
  };

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
  };

  if (battleResult) {
    return (
      <div className="container result-page">
        <h1>Battle Result</h1>
        <div className="card winner-card">
          <h2>Winner: <span className="highlight">{battleResult.winner}</span></h2>
          <p>Champions Points Earned: <span className="points">+{battleResult.championsPoints}</span></p>
        </div>
        <div className="scores">
          {battleResult.players.map((p, i) => (
            <div key={i} className="score-item">
              <span>{p.username}</span>
              <span>{p.score} pts</span>
            </div>
          ))}
        </div>
        <button onClick={() => window.location.reload()}>Back to Lobby</button>
      </div>
    );
  }

  if (room) {
    return (
      <div className="container battle-arena">
        <header className="battle-header">
          <div className="phase-info">
            <span className="badge">{room.currentPhase.toUpperCase()} PHASE</span>
            <h2>{room.problem.title}</h2>
          </div>
          <div className="timer-box">
            <span className="timer-label">TIME LEFT</span>
            <span className={`timer-clock ${timeLeft < 60 ? 'warning' : ''}`}>{formatTime(timeLeft)}</span>
          </div>
        </header>

        <main className="battle-main">
          <div className="problem-card card">
            <h3>Problem from {room.problem.platform}</h3>
            <p>Solve the challenge on the official platform and return here to mark it as completed.</p>
            <a href={room.problem.url} target="_blank" rel="noopener noreferrer" className="btn-link">
              Go to {room.problem.platform} &rarr;
            </a>
          </div>

          <div className="status-grid">
            {playersStatus.length > 1 ? playersStatus.map((p, i) => (
              <div key={i} className={`player-status card ${p.completed ? 'completed' : ''}`}>
                <div className="p-info">
                  <div className="avatar">{p.username[0]}</div>
                  <div className="p-details">
                    <span className="p-name">{p.username} {p.id === socket.id ? '(You)' : ''}</span>
                    <span className="p-state">{p.completed ? 'COMPLETED' : 'SOLVING...'}</span>
                  </div>
                </div>
                <div className="p-score">{p.score} pts</div>
              </div>
            )) : (
              <div className="solo-stats card">
                <p>Solo Practice Session</p>
                <h3>Score: {playersStatus[0]?.score || 0} pts</h3>
              </div>
            )}
          </div>
        </main>

        <footer className="battle-footer">
          <button
            className="btn-complete"
            onClick={handleComplete}
            disabled={playersStatus.find(p => p.id === socket.id)?.completed}
          >
            {playersStatus.find(p => p.id === socket.id)?.completed ? (room.isSolo ? 'Processing...' : 'Awaiting Opponent...') : 'I SOLVED IT!'}
          </button>
        </footer>
      </div>
    );
  }

  return (
    <div className="container landing">
      <div className="hero">
        <h1 className="logo">BIT<span>BATTLE</span></h1>
        <p className="subtitle">Real-time Competitive Coding Arena</p>
      </div>

      <div className="lobby-card card">
        {inQueue ? (
          <div className="searching">
            <div className="loader"></div>
            <p>Searching for an opponent...</p>
            <button className="btn-secondary" onClick={() => window.location.reload()}>Cancel</button>
          </div>
        ) : (
          <div className="join-form">
            <input
              type="text"
              placeholder="Enter your handle..."
              value={username}
              onChange={(e) => setUsername(e.target.value)}
            />
            <div className="button-group">
              <button onClick={handleJoinQueue}>FIND BATTLE</button>
              <button className="btn-secondary" onClick={handleJoinSolo}>SOLO PRACTICE</button>
            </div>
          </div>
        )}
      </div>

      <div className="rules">
        <div className="rule-item">
          <span className="icon">🛡️</span>
          <p>3 Problems: Easy (15m), Medium (30m), Hard (45m)</p>
        </div>
        <div className="rule-item">
          <span className="icon">🏆</span>
          <p>Get Champions Points for every win</p>
        </div>
      </div>
    </div>
  );
}

export default App;
