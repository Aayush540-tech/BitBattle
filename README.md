# ⚔️ BitBattle

**BitBattle** is a real-time competitive coding arena where two developers battle across three progressively difficult challenges. 

## 🚀 Features

- **Real-time Matchmaking**: Seamlessly pair with opponents for an unranked 1v1 battle.
- **Solo Practice Mode**: Jump straight into the arena alone to sharpen your skills.
- **3-Phase Battle System**:
  - **Easy**: 15 Minutes (Rating: 1000-1200)
  - **Medium**: 30 Minutes (Rating: 1300-1500)
  - **Hard**: 45 Minutes (Rating: 1500-1700)
- **Massive Problem Database**: Access to **19,000+ problems** dynamically fetched from:
  - **Codeforces** (11,000+)
  - **AtCoder** (8,000+)
  - **CodeChef**, **LeetCode**, and **HackerRank** (Curated Cache)
- **Self-Maintaining Engine**: The backend automatically refreshes the problem set from official APIs every 24 hours.
- **Champions Points**: Earn points for every victory and track your performance on the post-match dashboard.

## 🛠️ Tech Stack

- **Frontend**: React, Vite, Socket.io-client, Vanilla CSS (Premium Dark Mode)
- **Backend**: Node.js, Express, Socket.io
- **APIs**: Codeforces API, AtCoder (Kenkoooo) API

## ⚙️ Setup Instructions

### 1. Prerequisites
- Node.js (v18+)
- npm

### 2. Backend Setup
```bash
cd backend
npm install
npm run dev
```
*The backend will attempt to fetch 10k+ problems on first start.*

### 3. Frontend Setup
```bash
cd frontend
npm install
npm run dev
```

## 🎮 How to Play
1. Enter your handle in the lobby.
2. Click **FIND BATTLE** to enter the queue or **SOLO PRACTICE** to start immediately.
3. Solve the assigned problem on the external platform (e.g., LeetCode, Codeforces).
4. Return to BitBattle and click **I SOLVED IT!** to advance to the next phase.
5. Win the battle to claim your **Champions Points**!

---
*Built with ❤️ for competitive programmers.*
