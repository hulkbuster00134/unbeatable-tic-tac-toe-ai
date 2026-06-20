// =============================================================================
// Tic Tac Toe — Level 6+ Portfolio Version
// Features: Minimax AI with alpha-beta pruning, difficulty modes, symbol
//           choice, first-move control, AI thinking spinner, move preview,
//           theme switcher, tooltips, keyboard support (1-9), scoreboard,
//           sound effects (Web Audio API), rich game history with moves +
//           date/time, localStorage persistence, win-line animation,
//           streak tracking.
// =============================================================================


// ── Constants ─────────────────────────────────────────────────────────────────

const WINNING_COMBINATIONS = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8], // rows
  [0, 3, 6], [1, 4, 7], [2, 5, 8], // columns
  [0, 4, 8], [2, 4, 6],            // diagonals
];

// SVG coordinates for the animated winning line.
// Board: 3×3, each cell 100px + 10px gap → 110px step, centre at 50px.
const LINE_COORDS = {
  '0,1,2': { x1:  50, y1:  50, x2: 320, y2:  50 },
  '3,4,5': { x1:  50, y1: 160, x2: 320, y2: 160 },
  '6,7,8': { x1:  50, y1: 270, x2: 320, y2: 270 },
  '0,3,6': { x1:  50, y1:  50, x2:  50, y2: 320 },
  '1,4,7': { x1: 160, y1:  50, x2: 160, y2: 320 },
  '2,5,8': { x1: 270, y1:  50, x2: 270, y2: 320 },
  '0,4,8': { x1:  50, y1:  50, x2: 320, y2: 320 },
  '2,4,6': { x1: 320, y1:  50, x2:  50, y2: 320 },
};

// Keyboard keys 1-9 map to board indices 0-8
const KEY_MAP = { '1':0,'2':1,'3':2,'4':3,'5':4,'6':5,'7':6,'8':7,'9':8 };


// ── State ──────────────────────────────────────────────────────────────────────

let board        = Array(9).fill('');
let gameOver     = false;
let aiThinking   = false;
let gameStarted  = false;
let movesPlayed  = 0;          // moves in current game

let playerSymbol = 'X';
let aiSymbol     = 'O';
let difficulty   = 'hard';     // 'easy' | 'medium' | 'hard'
let firstMove    = 'random';   // 'random' | 'player' | 'ai'
let soundEnabled = true;
let currentTheme = 'dark';

// Persisted via localStorage
let scores  = { player: 0, ai: 0, draw: 0 };
let stats   = { played: 0, wins: 0, bestStreak: 0, currentStreak: 0 };
let history = [];   // [{ result, difficulty, playerSymbol, moves, date, time }]


// ── DOM References ─────────────────────────────────────────────────────────────

const cells          = [...document.querySelectorAll('.cell')];
const statusEl       = document.getElementById('status');
const scPlayer       = document.getElementById('sc-player');
const scAI           = document.getElementById('sc-ai');
const scDraw         = document.getElementById('sc-draw');
const statPlayed     = document.getElementById('stat-played');
const statWinrate    = document.getElementById('stat-winrate');
const statStreak     = document.getElementById('stat-streak');
const statCurStreak  = document.getElementById('stat-cur-streak');
const winLineEl      = document.getElementById('win-line-el');
const historyPanel   = document.getElementById('history-panel');
const historyList    = document.getElementById('history-list');
const soundBtn       = document.getElementById('sound-btn');
const aiLoader       = document.getElementById('ai-loader');


// ── Audio (Web Audio API — zero external files) ────────────────────────────────

const AudioCtx = window.AudioContext || window.webkitAudioContext;
let audioCtx = null;

function getAudioCtx() {
  if (!audioCtx) audioCtx = new AudioCtx();
  return audioCtx;
}

function playTone(freq, type = 'sine', dur = 0.12, vol = 0.15) {
  if (!soundEnabled) return;
  try {
    const ctx = getAudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    gain.gain.setValueAtTime(vol, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
    osc.start(ctx.currentTime);
    osc.stop(ctx.currentTime + dur);
  } catch (_) {}
}

const Sounds = {
  place : () => playTone(440, 'sine',     0.08, 0.15),
  aiMove: () => playTone(300, 'sine',     0.08, 0.10),
  win   : () => {
    playTone(523, 'sine', 0.15);
    setTimeout(() => playTone(659, 'sine', 0.15), 120);
    setTimeout(() => playTone(784, 'sine', 0.25), 240);
  },
  lose  : () => {
    playTone(300, 'sawtooth', 0.15);
    setTimeout(() => playTone(250, 'sawtooth', 0.25), 150);
  },
  draw  : () => playTone(370, 'triangle', 0.3, 0.12),
  click : () => playTone(600, 'sine', 0.05, 0.08),
};


// ── localStorage ──────────────────────────────────────────────────────────────

function saveData() {
  localStorage.setItem('ttt_scores',  JSON.stringify(scores));
  localStorage.setItem('ttt_stats',   JSON.stringify(stats));
  localStorage.setItem('ttt_history', JSON.stringify(history.slice(0, 50)));
  localStorage.setItem('ttt_theme',   currentTheme);
}

function loadData() {
  try {
    const s = localStorage.getItem('ttt_scores');
    const t = localStorage.getItem('ttt_stats');
    const h = localStorage.getItem('ttt_history');
    const th = localStorage.getItem('ttt_theme');
    if (s)  scores  = JSON.parse(s);
    if (t)  stats   = JSON.parse(t);
    if (h)  history = JSON.parse(h);
    if (th) applyTheme(th, false); // false = don't save again
  } catch (_) {}
}


// ── Theme ─────────────────────────────────────────────────────────────────────

function applyTheme(theme, save = true) {
  currentTheme = theme;
  document.documentElement.setAttribute('data-theme', theme);
  // Sync toggle buttons
  document.querySelectorAll('#theme-toggle .toggle-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.theme === theme);
  });
  if (save) saveData();
}


// ── Game Logic ─────────────────────────────────────────────────────────────────

/**
 * Returns { winner, combo } if a player has won, otherwise null.
 * Using [a, b, c] for clarity — b is the centre of the triple.
 */
function getWinner(b) {
  for (const combo of WINNING_COMBINATIONS) {
    const [a, b2, c] = combo;
    if (b[a] && b[a] === b[b2] && b[a] === b[c]) {
      return { winner: b[a], combo };
    }
  }
  return null;
}

function isBoardFull(b) {
  return b.every(v => v !== '');
}


// ── Minimax AI ─────────────────────────────────────────────────────────────────

/**
 * Minimax with alpha-beta pruning.
 *   AI (aiSymbol)     = maximiser  → wants score as HIGH as possible
 *   Human (playerSymbol) = minimiser → wants score as LOW as possible
 * Depth penalty: AI prefers fastest wins and latest losses.
 */
function minimax(b, isMaximising, depth, alpha, beta) {
  const result = getWinner(b);
  if (result) return result.winner === aiSymbol ? 10 - depth : depth - 10;
  if (isBoardFull(b)) return 0;

  if (isMaximising) {
    let best = -Infinity;
    for (let i = 0; i < 9; i++) {
      if (!b[i]) {
        b[i] = aiSymbol;
        best = Math.max(best, minimax(b, false, depth + 1, alpha, beta));
        b[i] = '';
        alpha = Math.max(alpha, best);
        if (beta <= alpha) break; // prune
      }
    }
    return best;
  } else {
    let best = Infinity;
    for (let i = 0; i < 9; i++) {
      if (!b[i]) {
        b[i] = playerSymbol;
        best = Math.min(best, minimax(b, true, depth + 1, alpha, beta));
        b[i] = '';
        beta = Math.min(beta, best);
        if (beta <= alpha) break; // prune
      }
    }
    return best;
  }
}

/**
 * Picks AI's move based on difficulty:
 *   easy   → always random
 *   medium → 70% minimax, 30% random
 *   hard   → always minimax
 */
function getBestMove() {
  const empty = board.map((_, i) => i).filter(i => !board[i]);
  if (empty.length === 0) return -1;

  const randomMove = () => empty[Math.floor(Math.random() * empty.length)];

  if (difficulty === 'easy') return randomMove();
  if (difficulty === 'medium' && Math.random() < 0.3) return randomMove();

  let bestScore = -Infinity;
  let bestIndex = -1;
  for (let i = 0; i < 9; i++) {
    if (!board[i]) {
      board[i] = aiSymbol;
      const score = minimax(board, false, 0, -Infinity, Infinity);
      board[i] = '';
      if (score > bestScore) { bestScore = score; bestIndex = i; }
    }
  }
  return bestIndex;
}


// ── UI Helpers ─────────────────────────────────────────────────────────────────

function setStatus(message, cssClass = '') {
  statusEl.textContent = message;
  statusEl.className = cssClass;
}

function showLoader() {
  aiLoader.classList.remove('hidden');
}

function hideLoader() {
  aiLoader.classList.add('hidden');
}

function setPreviewClass() {
  // Add preview-x or preview-o to all cells so hover shows the right symbol
  cells.forEach(cell => {
    cell.classList.remove('preview-x', 'preview-o');
    if (!cell.classList.contains('taken')) {
      cell.classList.add(playerSymbol === 'X' ? 'preview-x' : 'preview-o');
    }
  });
}

function updateScoreboard() {
  scPlayer.textContent = scores.player;
  scAI.textContent     = scores.ai;
  scDraw.textContent   = scores.draw;
}

function updateStatsStrip() {
  const wr = stats.played > 0
    ? Math.round((stats.wins / stats.played) * 100) + '%'
    : '0%';
  statPlayed.textContent    = stats.played;
  statWinrate.textContent   = wr;
  statStreak.textContent    = stats.bestStreak;
  statCurStreak.textContent = stats.currentStreak;
}

function markCell(index, symbol) {
  board[index] = symbol; // idempotent — may already be set by click pre-lock
  const cell = cells[index];
  cell.textContent = symbol;
  cell.classList.remove('preview-x', 'preview-o');
  cell.classList.add('taken', symbol === playerSymbol ? 'x-mark' : 'o-mark');
  // Restart pop animation
  cell.classList.remove('pop');
  void cell.offsetWidth;
  cell.classList.add('pop');
}

function highlightWinningCells(combo) {
  combo.forEach(i => cells[i].classList.add('winning'));
}

function drawWinLine(combo) {
  const key = combo.join(',');
  const c   = LINE_COORDS[key];
  if (!c) return;
  winLineEl.setAttribute('x1', c.x1);
  winLineEl.setAttribute('y1', c.y1);
  winLineEl.setAttribute('x2', c.x2);
  winLineEl.setAttribute('y2', c.y2);
  void winLineEl.offsetWidth;
  winLineEl.classList.add('animate');
}

function clearWinLine() {
  winLineEl.classList.remove('animate');
  winLineEl.setAttribute('x1', 0);
  winLineEl.setAttribute('y1', 0);
  winLineEl.setAttribute('x2', 0);
  winLineEl.setAttribute('y2', 0);
}

function addHistoryEntry(result) {
  const now  = new Date();
  history.unshift({
    result,
    difficulty,
    playerSymbol,
    moves: movesPlayed,
    date: now.toLocaleDateString([], { month: 'short', day: 'numeric' }),
    time: now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
  });
  renderHistory();
}

function renderHistory() {
  if (history.length === 0) {
    historyList.innerHTML =
      '<div class="history-item" style="justify-content:center;color:var(--text-subtle)">No games yet</div>';
    return;
  }

  const diffLabel = { easy: 'Easy', medium: 'Medium', hard: 'Hard' };
  const resultLabel = { win: 'You Won', lose: 'AI Won', draw: 'Draw' };

  historyList.innerHTML = history.slice(0, 20).map((item, idx) => {
    const badge  = `badge-${item.result === 'draw' ? 'draw' : item.result}`;
    const gameNo = history.length - idx;
    return `
      <div class="history-item">
        <div class="history-meta">
          <span class="h-detail">Game #${gameNo} &nbsp;·&nbsp; ${diffLabel[item.difficulty] || item.difficulty} &nbsp;·&nbsp; ${item.moves} moves &nbsp;·&nbsp; played as ${item.playerSymbol}</span>
          <span class="h-date">${item.date} at ${item.time}</span>
        </div>
        <span class="result-badge ${badge}">${resultLabel[item.result]}</span>
      </div>`;
  }).join('');
}


// ── Game Flow ──────────────────────────────────────────────────────────────────

function handleGameOver(result, combo) {
  gameOver = true;
  hideLoader();
  stats.played++;

  if (result === 'player') {
    scores.player++;
    stats.wins++;
    stats.currentStreak++;
    if (stats.currentStreak > stats.bestStreak) stats.bestStreak = stats.currentStreak;
    setStatus('You win! 🎉', 'win');
    if (combo) { highlightWinningCells(combo); drawWinLine(combo); }
    Sounds.win();
    addHistoryEntry('win');
  } else if (result === 'ai') {
    scores.ai++;
    stats.currentStreak = 0;
    setStatus('AI wins! Better luck next time.', 'lose');
    if (combo) { highlightWinningCells(combo); drawWinLine(combo); }
    Sounds.lose();
    addHistoryEntry('lose');
  } else {
    scores.draw++;
    stats.currentStreak = 0;
    setStatus("It's a draw!", 'draw');
    Sounds.draw();
    addHistoryEntry('draw');
  }

  updateScoreboard();
  updateStatsStrip();
  saveData();
}

function aiTurn() {
  if (gameOver) return;

  aiThinking = true;
  showLoader();
  setStatus('AI is thinking…', 'thinking');

  const delay = difficulty === 'easy' ? 300 : 500;

  setTimeout(() => {
    const index = getBestMove();
    if (index === -1) { aiThinking = false; hideLoader(); return; }

    markCell(index, aiSymbol);
    movesPlayed++;
    Sounds.aiMove();

    const result = getWinner(board);
    if (result) {
      handleGameOver('ai', result.combo);
    } else if (isBoardFull(board)) {
      handleGameOver('draw', null);
    } else {
      setStatus(`Your turn  (${playerSymbol})`);
      hideLoader();
    }

    aiThinking = false;
  }, delay);
}

function handlePlayerMove(index) {
  // Triple-lock: state flags + board array (pre-set below prevents rapid re-click)
  if (!gameStarted || gameOver || aiThinking || board[index] !== '') return;

  // Pre-lock the cell synchronously so rapid clicks see it as taken immediately
  board[index] = playerSymbol;
  movesPlayed++;

  markCell(index, playerSymbol);
  Sounds.place();

  const result = getWinner(board);
  if (result) { handleGameOver('player', result.combo); return; }
  if (isBoardFull(board))  { handleGameOver('draw', null);   return; }

  aiTurn();
}

function startGame() {
  board       = Array(9).fill('');
  gameOver    = false;
  aiThinking  = false;
  gameStarted = true;
  movesPlayed = 0;

  cells.forEach(cell => {
    cell.textContent = '';
    cell.className   = 'cell';
  });

  clearWinLine();
  hideLoader();
  setPreviewClass();

  // Decide who goes first
  let aiFirst = false;
  if (firstMove === 'ai')     aiFirst = true;
  else if (firstMove === 'random') aiFirst = Math.random() < 0.5;

  if (aiFirst) {
    setStatus(`AI goes first  (${aiSymbol})`);
    setTimeout(aiTurn, 500);
  } else {
    setStatus(`Your turn  (${playerSymbol})`);
  }
}


// ── Event Listeners ────────────────────────────────────────────────────────────

// Cell clicks
cells.forEach(cell => {
  cell.addEventListener('click', () => {
    handlePlayerMove(Number(cell.dataset.i));
  });
});

// Keyboard: 1-9 map to board cells
document.addEventListener('keydown', e => {
  if (e.key in KEY_MAP) {
    handlePlayerMove(KEY_MAP[e.key]);
  }
});

// New game
document.getElementById('new-game-btn').addEventListener('click', () => {
  Sounds.click();
  startGame();
});

// Reset scores
document.getElementById('reset-scores-btn').addEventListener('click', () => {
  Sounds.click();
  scores  = { player: 0, ai: 0, draw: 0 };
  stats   = { played: 0, wins: 0, bestStreak: 0, currentStreak: 0 };
  history = [];
  updateScoreboard();
  updateStatsStrip();
  renderHistory();
  saveData();
});

// Symbol toggle
document.querySelectorAll('#symbol-toggle .toggle-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    if (gameStarted && !gameOver) return; // block mid-game switch
    Sounds.click();
    document.querySelectorAll('#symbol-toggle .toggle-btn')
      .forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    playerSymbol = btn.dataset.symbol;
    aiSymbol     = playerSymbol === 'X' ? 'O' : 'X';
  });
});

// First-move toggle
document.querySelectorAll('#first-toggle .toggle-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    Sounds.click();
    document.querySelectorAll('#first-toggle .toggle-btn')
      .forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    firstMove = btn.dataset.first;
  });
});

// Difficulty toggle
document.querySelectorAll('#diff-toggle .toggle-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    Sounds.click();
    document.querySelectorAll('#diff-toggle .toggle-btn')
      .forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    difficulty = btn.dataset.diff;
  });
});

// Theme toggle
document.querySelectorAll('#theme-toggle .toggle-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    Sounds.click();
    applyTheme(btn.dataset.theme);
  });
});

// Sound toggle
soundBtn.addEventListener('click', () => {
  soundEnabled = !soundEnabled;
  soundBtn.textContent = soundEnabled ? '🔊' : '🔇';
});

// History panel
document.getElementById('history-btn').addEventListener('click', () => {
  Sounds.click();
  historyPanel.classList.toggle('hidden');
  renderHistory();
});

document.getElementById('close-history').addEventListener('click', () => {
  historyPanel.classList.add('hidden');
});


// ── Init ───────────────────────────────────────────────────────────────────────

loadData();
updateScoreboard();
updateStatsStrip();
renderHistory();
setStatus('Press New Game to start');
