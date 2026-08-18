// Game State & Configuration
const WINNING_COMBOS = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8], // Rows
  [0, 3, 6], [1, 4, 7], [2, 5, 8], // Columns
  [0, 4, 8], [2, 4, 6]             // Diagonals
];

let currentMode = '2p'; // '2p' | 'mp'
let boardState = Array(9).fill('');
let currentTurn = 'X';
let isGameActive = true;

// 2-Player State
let player1Name = 'Player 1';
let player2Name = 'Player 2';
let scores2P = { p1: 0, p2: 0, ties: 0 };

// Multiplayer State (3+ players)
let mpPlayers = [
  { id: 'p_1', name: 'Player 1', played: 0, won: 0, lost: 0, drawn: 0, points: 0 },
  { id: 'p_2', name: 'Player 2', played: 0, won: 0, lost: 0, drawn: 0, points: 0 },
  { id: 'p_3', name: 'Player 3', played: 0, won: 0, lost: 0, drawn: 0, points: 0 }
];
let mpMatchQueue = [];
let mpCurrentMatchIndex = 0;

// Match History
let matchHistory = [];

// DOM Elements
const tab2P = document.getElementById('tab-2p');
const tabMP = document.getElementById('tab-mp');

const view2PHeader = document.getElementById('view-2p-header');
const viewMPHeader = document.getElementById('view-mp-header');
const mpSidebarSection = document.getElementById('mp-sidebar-section');

const cardP1 = document.getElementById('card-p1');
const cardP2 = document.getElementById('card-p2');
const nameP1Input = document.getElementById('name-p1');
const nameP2Input = document.getElementById('name-p2');
const scoreP1El = document.getElementById('score-p1');
const scoreP2El = document.getElementById('score-p2');
const scoreTiesEl = document.getElementById('score-ties');

const mpCurrentP1El = document.getElementById('mp-current-p1');
const mpCurrentP2El = document.getElementById('mp-current-p2');
const mpRoundInfoEl = document.getElementById('mp-round-info');

const statusBanner = document.getElementById('status-banner');
const statusText = document.getElementById('status-text');
const cells = document.querySelectorAll('.cell');

const btnNextRound = document.getElementById('btn-next-round');
const btnResetBoard = document.getElementById('btn-reset-board');
const btnResetScores = document.getElementById('btn-reset-scores');

const addPlayerForm = document.getElementById('add-player-form');
const newPlayerNameInput = document.getElementById('new-player-name');
const playersChipsContainer = document.getElementById('players-chips');
const leaderboardBody = document.getElementById('leaderboard-body');

const historyList = document.getElementById('history-list');
const btnClearHistory = document.getElementById('btn-clear-history');

// Initialization
function init() {
  loadSavedData();
  setupEventListeners();
  buildMpMatchQueue();
  renderModeView();
  resetBoard();
  renderLeaderboard();
  renderPlayerChips();
  renderHistory();
}

// Event Listeners
function setupEventListeners() {
  // Mode Tabs
  tab2P.addEventListener('click', () => switchMode('2p'));
  tabMP.addEventListener('click', () => switchMode('mp'));

  // Player Name Inputs in 2P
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

  // Board Cells
  cells.forEach(cell => {
    cell.addEventListener('click', handleCellClick);
  });

  // Game Control Buttons
  btnNextRound.addEventListener('click', handleNextRound);
  btnResetBoard.addEventListener('click', () => resetBoard(true));
  btnResetScores.addEventListener('click', handleResetScores);

  // Multiplayer Player Form
  addPlayerForm.addEventListener('submit', handleAddPlayer);

  // History Clear
  btnClearHistory.addEventListener('click', () => {
    matchHistory = [];
    renderHistory();
    saveData();
  });
}

// Mode Switching
function switchMode(mode) {
  if (currentMode === mode) return;
  currentMode = mode;

  tab2P.classList.toggle('active', mode === '2p');
  tabMP.classList.toggle('active', mode === 'mp');

  renderModeView();
  resetBoard();
}

function renderModeView() {
  if (currentMode === '2p') {
    view2PHeader.style.display = 'grid';
    viewMPHeader.style.display = 'none';
    mpSidebarSection.style.display = 'none';
  } else {
    view2PHeader.style.display = 'none';
    viewMPHeader.style.display = 'block';
    mpSidebarSection.style.display = 'block';
    updateMpHeader();
  }
  updateTurnStatus();
}

// Cell Click Handler
function handleCellClick(e) {
  const cell = e.target;
  const index = parseInt(cell.getAttribute('data-index'), 10);

  if (boardState[index] !== '' || !isGameActive) return;

  // Make Move
  boardState[index] = currentTurn;
  cell.textContent = currentTurn;
  cell.classList.add(currentTurn.toLowerCase(), 'filled');

  // Check Game End
  const winningLine = checkWin(currentTurn);
  if (winningLine) {
    handleWin(currentTurn, winningLine);
    return;
  }

  if (checkDraw()) {
    handleDraw();
    return;
  }

  // Switch Turn
  currentTurn = currentTurn === 'X' ? 'O' : 'X';
  updateTurnStatus();
}

// Check Win Condition
function checkWin(playerSymbol) {
  for (const combo of WINNING_COMBOS) {
    const [a, b, c] = combo;
    if (
      boardState[a] === playerSymbol &&
      boardState[b] === playerSymbol &&
      boardState[c] === playerSymbol
    ) {
      return combo;
    }
  }
  return null;
}

// Check Draw Condition
function checkDraw() {
  return boardState.every(cell => cell !== '');
}

// Handle Win
function handleWin(winnerSymbol, winningCombo) {
  isGameActive = false;

  // Highlight winning cells
  winningCombo.forEach(index => {
    cells[index].classList.add('winning-cell');
  });

  let winnerName = '';
  if (currentMode === '2p') {
    winnerName = winnerSymbol === 'X' ? player1Name : player2Name;
    if (winnerSymbol === 'X') {
      scores2P.p1++;
    } else {
      scores2P.p2++;
    }
    updateScoreboard2P();
  } else {
    const currentMatch = getCurrentMpMatch();
    const winnerPlayer = winnerSymbol === 'X' ? currentMatch.p1 : currentMatch.p2;
    const loserPlayer = winnerSymbol === 'X' ? currentMatch.p2 : currentMatch.p1;

    winnerName = winnerPlayer.name;

    // Update MP Player stats (Win = +3 pts)
    winnerPlayer.played++;
    winnerPlayer.won++;
    winnerPlayer.points += 3;

    loserPlayer.played++;
    loserPlayer.lost++;

    renderLeaderboard();
  }

  statusText.textContent = `🎉 ${winnerName} Wins!`;
  addHistoryRecord(winnerName, 'win');
  saveData();
}

// Handle Draw
function handleDraw() {
  isGameActive = false;

  if (currentMode === '2p') {
    scores2P.ties++;
    updateScoreboard2P();
    addHistoryRecord(`${player1Name} vs ${player2Name}`, 'draw');
  } else {
    const currentMatch = getCurrentMpMatch();
    currentMatch.p1.played++;
    currentMatch.p1.drawn++;
    currentMatch.p1.points += 1;

    currentMatch.p2.played++;
    currentMatch.p2.drawn++;
    currentMatch.p2.points += 1;

    renderLeaderboard();
    addHistoryRecord(`${currentMatch.p1.name} vs ${currentMatch.p2.name}`, 'draw');
  }

  statusText.textContent = `🤝 It's a Draw!`;
  saveData();
}

// Update Active Turn Indicator
function updateTurnStatus() {
  if (!isGameActive) return;

  if (currentMode === '2p') {
    const activePlayerName = currentTurn === 'X' ? player1Name : player2Name;
    statusText.textContent = `${activePlayerName}'s Turn (${currentTurn})`;

    cardP1.classList.toggle('active', currentTurn === 'X');
    cardP2.classList.toggle('active', currentTurn === 'O');
  } else {
    const currentMatch = getCurrentMpMatch();
    if (!currentMatch) {
      statusText.textContent = 'Please add at least 2 players';
      return;
    }
    const activePlayer = currentTurn === 'X' ? currentMatch.p1 : currentMatch.p2;
    statusText.textContent = `${activePlayer.name}'s Turn (${currentTurn})`;
  }
}

// Reset Board
function resetBoard(keepTurn = false) {
  boardState = Array(9).fill('');
  isGameActive = true;

  if (!keepTurn) {
    currentTurn = 'X';
  }

  cells.forEach(cell => {
    cell.textContent = '';
    cell.className = 'cell';
  });

  updateTurnStatus();
}

// Next Round Handler
function handleNextRound() {
  if (currentMode === 'mp' && mpMatchQueue.length > 0) {
    mpCurrentMatchIndex = (mpCurrentMatchIndex + 1) % mpMatchQueue.length;
    updateMpHeader();
  }
  resetBoard();
}

// Reset Scores
function handleResetScores() {
  if (confirm('Are you sure you want to reset all scores for this mode?')) {
    if (currentMode === '2p') {
      scores2P = { p1: 0, p2: 0, ties: 0 };
      updateScoreboard2P();
    } else {
      mpPlayers.forEach(p => {
        p.played = 0;
        p.won = 0;
        p.lost = 0;
        p.drawn = 0;
        p.points = 0;
      });
      renderLeaderboard();
    }
    resetBoard();
    saveData();
  }
}

// 2-Player Scoreboard Updates
function updateScoreboard2P() {
  scoreP1El.textContent = scores2P.p1;
  scoreP2El.textContent = scores2P.p2;
  scoreTiesEl.textContent = scores2P.ties;
}

// Multiplayer Helpers & Queue
function buildMpMatchQueue() {
  mpMatchQueue = [];
  if (mpPlayers.length < 2) return;

  // Generate round-robin match fixtures
  for (let i = 0; i < mpPlayers.length; i++) {
    for (let j = i + 1; j < mpPlayers.length; j++) {
      mpMatchQueue.push({ p1: mpPlayers[i], p2: mpPlayers[j] });
    }
  }

  if (mpCurrentMatchIndex >= mpMatchQueue.length) {
    mpCurrentMatchIndex = 0;
  }
}

function getCurrentMpMatch() {
  if (mpMatchQueue.length === 0) return null;
  return mpMatchQueue[mpCurrentMatchIndex];
}

function updateMpHeader() {
  const match = getCurrentMpMatch();
  if (!match) {
    mpCurrentP1El.textContent = 'Add players';
    mpCurrentP2El.textContent = 'to start';
    mpRoundInfoEl.textContent = 'Requires at least 2 players';
    return;
  }

  mpCurrentP1El.textContent = `${match.p1.name} (X)`;
  mpCurrentP2El.textContent = `${match.p2.name} (O)`;

  const nextIndex = (mpCurrentMatchIndex + 1) % mpMatchQueue.length;
  const nextMatch = mpMatchQueue[nextIndex];
  mpRoundInfoEl.textContent = `Match ${mpCurrentMatchIndex + 1} of ${mpMatchQueue.length} • Next up: ${nextMatch.p1.name} vs ${nextMatch.p2.name}`;
}

// Add Player in Multiplayer
function handleAddPlayer(e) {
  e.preventDefault();
  const name = newPlayerNameInput.value.trim();
  if (!name) return;

  // Check duplicate
  if (mpPlayers.some(p => p.name.toLowerCase() === name.toLowerCase())) {
    alert('A player with this name already exists!');
    return;
  }

  const newPlayer = {
    id: 'p_' + Date.now(),
    name: name,
    played: 0,
    won: 0,
    lost: 0,
    drawn: 0,
    points: 0
  };

  mpPlayers.push(newPlayer);
  newPlayerNameInput.value = '';

  buildMpMatchQueue();
  renderPlayerChips();
  renderLeaderboard();
  updateMpHeader();
  saveData();
}

// Remove Player in Multiplayer
function removePlayer(playerId) {
  if (mpPlayers.length <= 2) {
    alert('Multiplayer mode requires at least 2 players.');
    return;
  }

  mpPlayers = mpPlayers.filter(p => p.id !== playerId);
  buildMpMatchQueue();
  renderPlayerChips();
  renderLeaderboard();
  updateMpHeader();
  resetBoard();
  saveData();
}

// Render Player Chips
function renderPlayerChips() {
  playersChipsContainer.innerHTML = '';
  mpPlayers.forEach(player => {
    const chip = document.createElement('div');
    chip.className = 'player-chip';
    chip.innerHTML = `
      <span>${escapeHtml(player.name)}</span>
      <button class="remove-chip" data-id="${player.id}" title="Remove player">&times;</button>
    `;
    chip.querySelector('.remove-chip').addEventListener('click', () => removePlayer(player.id));
    playersChipsContainer.appendChild(chip);
  });
}

// Render Leaderboard
function renderLeaderboard() {
  // Sort players by points desc, then won desc, then played asc
  const sorted = [...mpPlayers].sort((a, b) => {
    if (b.points !== a.points) return b.points - a.points;
    if (b.won !== a.won) return b.won - a.won;
    return a.played - b.played;
  });

  leaderboardBody.innerHTML = '';
  sorted.forEach((p, idx) => {
    const tr = document.createElement('tr');
    if (idx === 0 && p.points > 0) tr.classList.add('top-player');
    tr.innerHTML = `
      <td>${idx + 1}</td>
      <td><strong>${escapeHtml(p.name)}</strong></td>
      <td>${p.played}</td>
      <td>${p.won}</td>
      <td>${p.lost}</td>
      <td>${p.drawn}</td>
      <td class="pts-cell">${p.points}</td>
    `;
    leaderboardBody.appendChild(tr);
  });
}

// Match History
function addHistoryRecord(resultTitle, type) {
  const record = {
    id: Date.now(),
    title: resultTitle,
    type: type, // 'win' | 'draw'
    mode: currentMode === '2p' ? '2-Player' : 'Multiplayer',
    time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  };

  matchHistory.unshift(record);
  if (matchHistory.length > 20) matchHistory.pop(); // Keep last 20
  renderHistory();
}

function renderHistory() {
  if (matchHistory.length === 0) {
    historyList.innerHTML = '<div class="empty-history">No matches played yet. Start a game!</div>';
    return;
  }

  historyList.innerHTML = '';
  matchHistory.forEach(item => {
    const div = document.createElement('div');
    div.className = 'history-item';
    div.innerHTML = `
      <div>
        <span class="${item.type === 'win' ? 'winner' : 'draw'}">
          ${item.type === 'win' ? '🏆 ' + escapeHtml(item.title) : '🤝 ' + escapeHtml(item.title)}
        </span>
        <div class="time">${item.mode} • ${item.time}</div>
      </div>
    `;
    historyList.appendChild(div);
  });
}

// LocalStorage Persistence
function saveData() {
  try {
    const data = {
      scores2P,
      player1Name,
      player2Name,
      mpPlayers,
      matchHistory
    };
    localStorage.setItem('tictactoe_state', JSON.stringify(data));
  } catch (e) {
    console.warn('Could not save to localStorage:', e);
  }
}

function loadSavedData() {
  try {
    const saved = localStorage.getItem('tictactoe_state');
    if (saved) {
      const data = JSON.parse(saved);
      if (data.scores2P) scores2P = data.scores2P;
      if (data.player1Name) {
        player1Name = data.player1Name;
        nameP1Input.value = player1Name;
      }
      if (data.player2Name) {
        player2Name = data.player2Name;
        nameP2Input.value = player2Name;
      }
      if (data.mpPlayers && Array.isArray(data.mpPlayers) && data.mpPlayers.length >= 2) {
        mpPlayers = data.mpPlayers;
      }
      if (data.matchHistory && Array.isArray(data.matchHistory)) {
        matchHistory = data.matchHistory;
      }
      updateScoreboard2P();
    }
  } catch (e) {
    console.warn('Could not load from localStorage:', e);
  }
}

// Utility: Escape HTML for security
function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

// Initialize on DOM load
document.addEventListener('DOMContentLoaded', init);
