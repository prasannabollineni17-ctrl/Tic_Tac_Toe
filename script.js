// Winning Combinations
const WINNING_COMBOS = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8], // Rows
  [0, 3, 6], [1, 4, 7], [2, 5, 8], // Columns
  [0, 4, 8], [2, 4, 6]             // Diagonals
];

// Game State
let boardState = Array(9).fill('');
let currentTurn = 'X';
let isGameActive = true;

// Player Details & Scores
let player1Name = 'Player 1';
let player2Name = 'Player 2';
let scores = { p1: 0, p2: 0, ties: 0 };
let matchHistory = [];

// DOM Elements
const cardP1 = document.getElementById('card-p1');
const cardP2 = document.getElementById('card-p2');
const nameP1Input = document.getElementById('name-p1');
const nameP2Input = document.getElementById('name-p2');
const scoreP1El = document.getElementById('score-p1');
const scoreP2El = document.getElementById('score-p2');
const scoreTiesEl = document.getElementById('score-ties');

const statusText = document.getElementById('status-text');
const cells = document.querySelectorAll('.cell');

const btnNextRound = document.getElementById('btn-next-round');
const btnResetBoard = document.getElementById('btn-reset-board');
const btnResetScores = document.getElementById('btn-reset-scores');

const historyList = document.getElementById('history-list');
const btnClearHistory = document.getElementById('btn-clear-history');

// Initialization
function init() {
  loadSavedData();
  setupEventListeners();
  resetBoard();
  updateScoreboard();
  renderHistory();
}

// Event Listeners
function setupEventListeners() {
  // Player Renaming
  nameP1Input.addEventListener('input', (e) => {
    player1Name = e.target.value.trim() || 'Player 1';
    updateTurnStatus();
    saveData();
  });

  nameP2Input.addEventListener('input', (e) => {
    player2Name = e.target.value.trim() || 'Player 2';
    updateTurnStatus();
    saveData();
  });

  // Cell Click Handling
  cells.forEach(cell => {
    cell.addEventListener('click', handleCellClick);
  });

  // Controls
  btnNextRound.addEventListener('click', () => resetBoard(false));
  btnResetBoard.addEventListener('click', () => resetBoard(true));
  btnResetScores.addEventListener('click', handleResetScores);

  // History
  btnClearHistory.addEventListener('click', () => {
    matchHistory = [];
    renderHistory();
    saveData();
  });
}

// Handle Board Cell Click
function handleCellClick(e) {
  const cell = e.target;
  const index = parseInt(cell.getAttribute('data-index'), 10);

  if (boardState[index] !== '' || !isGameActive) return;

  // Place Symbol
  boardState[index] = currentTurn;
  cell.textContent = currentTurn;
  cell.classList.add(currentTurn.toLowerCase(), 'filled');

  // Check Win Condition
  const winningLine = checkWin(currentTurn);
  if (winningLine) {
    handleWin(currentTurn, winningLine);
    return;
  }

  // Check Draw Condition
  if (checkDraw()) {
    handleDraw();
    return;
  }

  // Next Turn
  currentTurn = currentTurn === 'X' ? 'O' : 'X';
  updateTurnStatus();
}

// Win Detection
function checkWin(symbol) {
  for (const combo of WINNING_COMBOS) {
    const [a, b, c] = combo;
    if (
      boardState[a] === symbol &&
      boardState[b] === symbol &&
      boardState[c] === symbol
    ) {
      return combo;
    }
  }
  return null;
}

// Draw Detection
function checkDraw() {
  return boardState.every(cell => cell !== '');
}

// Handle Win
function handleWin(winnerSymbol, winningCombo) {
  isGameActive = false;

  // Highlight Winning Cells
  winningCombo.forEach(index => {
    cells[index].classList.add('winning-cell');
  });

  const winnerName = winnerSymbol === 'X' ? player1Name : player2Name;
  if (winnerSymbol === 'X') {
    scores.p1++;
  } else {
    scores.p2++;
  }

  updateScoreboard();
  statusText.textContent = `🌿 ${winnerName} Wins!`;
  addHistoryRecord(`${winnerName} Won`, 'win');
  saveData();
}

// Handle Draw
function handleDraw() {
  isGameActive = false;
  scores.ties++;

  updateScoreboard();
  statusText.textContent = `🤝 It's a Tie!`;
  addHistoryRecord(`${player1Name} vs ${player2Name}`, 'draw');
  saveData();
}

// Update Active Turn Indicator
function updateTurnStatus() {
  if (!isGameActive) return;

  const activePlayerName = currentTurn === 'X' ? player1Name : player2Name;
  statusText.textContent = `${activePlayerName}'s Turn (${currentTurn})`;

  cardP1.classList.toggle('active', currentTurn === 'X');
  cardP2.classList.toggle('active', currentTurn === 'O');
}

// Reset Board
function resetBoard(keepSameTurn = false) {
  boardState = Array(9).fill('');
  isGameActive = true;

  if (!keepSameTurn) {
    currentTurn = 'X';
  }

  cells.forEach(cell => {
    cell.textContent = '';
    cell.className = 'cell';
  });

  updateTurnStatus();
}

// Reset Scores
function handleResetScores() {
  if (confirm('Reset all scores for both players to 0?')) {
    scores = { p1: 0, p2: 0, ties: 0 };
    updateScoreboard();
    resetBoard();
    saveData();
  }
}

// Scoreboard Update
function updateScoreboard() {
  scoreP1El.textContent = scores.p1;
  scoreP2El.textContent = scores.p2;
  scoreTiesEl.textContent = scores.ties;
}

// Match History
function addHistoryRecord(title, type) {
  const record = {
    id: Date.now(),
    title: title,
    type: type,
    time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  };

  matchHistory.unshift(record);
  if (matchHistory.length > 15) matchHistory.pop();
  renderHistory();
}

function renderHistory() {
  if (matchHistory.length === 0) {
    historyList.innerHTML = '<div class="empty-history">No rounds played yet. Make your first move!</div>';
    return;
  }

  historyList.innerHTML = '';
  matchHistory.forEach(item => {
    const div = document.createElement('div');
    div.className = 'history-item';
    div.innerHTML = `
      <span class="${item.type === 'win' ? 'winner' : 'draw'}">
        ${item.type === 'win' ? '🌿 ' + escapeHtml(item.title) : '🤝 ' + escapeHtml(item.title)}
      </span>
      <span class="time">${item.time}</span>
    `;
    historyList.appendChild(div);
  });
}

// Local Storage
function saveData() {
  try {
    const data = {
      scores,
      player1Name,
      player2Name,
      matchHistory
    };
    localStorage.setItem('tictactoe_2p_state', JSON.stringify(data));
  } catch (e) {
    console.warn('Could not save to localStorage:', e);
  }
}

function loadSavedData() {
  try {
    const saved = localStorage.getItem('tictactoe_2p_state');
    if (saved) {
      const data = JSON.parse(saved);
      if (data.scores) scores = data.scores;
      if (data.player1Name) {
        player1Name = data.player1Name;
        nameP1Input.value = player1Name;
      }
      if (data.player2Name) {
        player2Name = data.player2Name;
        nameP2Input.value = player2Name;
      }
      if (data.matchHistory && Array.isArray(data.matchHistory)) {
        matchHistory = data.matchHistory;
      }
    }
  } catch (e) {
    console.warn('Could not load from localStorage:', e);
  }
}

// Escape HTML Helper
function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

// Initialize on DOM load
document.addEventListener('DOMContentLoaded', init);
