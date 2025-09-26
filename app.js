(function(){
  const EMOJIS = ["🍎","🍌","🍇","🍓","🍑","🍍","🥝","🍉","🥥","🍒","🍋","🥭","🍊","🍐","🥑","🍆"];
  const DIFFICULTY = {
    easy: {cols:4, rows:3, pairs:6},
    medium: {cols:4, rows:4, pairs:8},
    hard: {cols:6, rows:4, pairs:12}
  };

  const boardEl = document.getElementById('board');
  const timerEl = document.getElementById('timer');
  const movesEl = document.getElementById('moves');
  const pairsEl = document.getElementById('pairs');
  const bestEl = document.getElementById('best');
  const difficultySelect = document.getElementById('difficulty');
  const restartBtn = document.getElementById('restartBtn');
  const modal = document.getElementById('modal');
  const modalStats = document.getElementById('modal-stats');
  const playAgain = document.getElementById('playAgain');
  const closeModal = document.getElementById('closeModal');

  let state = {
    difficulty: difficultySelect.value,
    deck: [],
    flipped: [],
    matchedCount: 0,
    moves: 0,
    timerInterval: null,
    secondsElapsed: 0,
    started: false,
    lockBoard: false
  };

  function shuffle(array){
    for (let i = array.length - 1; i > 0; i--){
      const j = Math.floor(Math.random() * (i + 1));
      [array[i], array[j]] = [array[j], array[i]];
    }
    return array;
  }

  function formatTime(s){
    const mm = String(Math.floor(s / 60)).padStart(2,'0');
    const ss = String(s % 60).padStart(2,'0');
    return `${mm}:${ss}`;
  }

  function startTimer(){
    if (state.timerInterval) return;
    state.started = true;
    state.timerInterval = setInterval(() => {
      state.secondsElapsed++;
      timerEl.textContent = formatTime(state.secondsElapsed);
    }, 1000);
  }
  function stopTimer(){
    clearInterval(state.timerInterval);
    state.timerInterval = null;
    state.started = false;
  }
  function resetTimer(){
    stopTimer();
    state.secondsElapsed = 0;
    timerEl.textContent = '00:00';
  }

  function updateStats(){
    movesEl.textContent = state.moves;
    const totalPairs = DIFFICULTY[state.difficulty].pairs;
    pairsEl.innerHTML = `${state.matchedCount} / ${totalPairs}`;
    loadBestDisplay();
  }

  function bestKey(difficulty){ return `memoryBest_${difficulty}`; }
  function saveBest(difficulty, seconds, moves){
    const payload = { seconds, moves };
    localStorage.setItem(bestKey(difficulty), JSON.stringify(payload));
  }
  function loadBest(difficulty){
    try {
      return JSON.parse(localStorage.getItem(bestKey(difficulty)));
    } catch { return null; }
  }
  function loadBestDisplay(){
    const b = loadBest(state.difficulty);
    bestEl.textContent = b ? `${formatTime(b.seconds)} • ${b.moves} moves` : '—';
  }

  function makeDeck(pairsCount){
    const chosen = [...EMOJIS];
    shuffle(chosen);
    const selected = chosen.slice(0, pairsCount);
    const deck = [];
    selected.forEach((sym, i) => {
      deck.push({id: `p${i}-a`, symbol: sym});
      deck.push({id: `p${i}-b`, symbol: sym});
    });
    return shuffle(deck);
  }

  function applyGridSize(cols){
    boardEl.style.gridTemplateColumns = `repeat(${cols}, minmax(70px, 1fr))`;
  }

  function renderBoard(){
    const config = DIFFICULTY[state.difficulty];
    applyGridSize(config.cols);
    boardEl.innerHTML = '';
    state.deck.forEach(cardData => {
      const card = document.createElement('button');
      card.className = 'card';
      card.type = 'button';
      card.dataset.id = cardData.id;
      card.dataset.symbol = cardData.symbol;
      card.innerHTML = `
        <div class="card-face back">?</div>
        <div class="card-face front">${cardData.symbol}</div>
      `;
      card.addEventListener('click', () => onCardClick(card));
      boardEl.appendChild(card);
    });
    updateStats();
  }

  function onCardClick(cardEl){
    if (state.lockBoard) return;
    if (cardEl.classList.contains('flipped') || cardEl.classList.contains('matched')) return;
    if (!state.started) startTimer();

    cardEl.classList.add('flipped');
    state.flipped.push(cardEl);

    if (state.flipped.length === 2){
      state.moves++;
      updateStats();
      checkMatch();
    }
  }

  function checkMatch(){
    const [a,b] = state.flipped;
    state.lockBoard = true;
    const match = a.dataset.symbol === b.dataset.symbol;
    if (match){
      setTimeout(() => {
        a.classList.add('matched');
        b.classList.add('matched');
        a.disabled = true; b.disabled = true;
        state.matchedCount++;
        state.flipped = [];
        state.lockBoard = false;
        updateStats();
        if (state.matchedCount >= DIFFICULTY[state.difficulty].pairs){
          onWin();
        }
      }, 250);
    } else {
      setTimeout(() => {
        a.classList.remove('flipped');
        b.classList.remove('flipped');
        state.flipped = [];
        state.lockBoard = false;
      }, 900);
    }
  }

  function onWin(){
    stopTimer();
    modalStats.textContent = `Time: ${formatTime(state.secondsElapsed)} • Moves: ${state.moves}`;
    modal.classList.add('show');
    modal.setAttribute('aria-hidden','false');

    const prev = loadBest(state.difficulty);
    let shouldSave = false;
    if (!prev) shouldSave = true;
    else if (state.secondsElapsed < prev.seconds) shouldSave = true;
    else if (state.secondsElapsed === prev.seconds && state.moves < prev.moves) shouldSave = true;
    if (shouldSave) saveBest(state.difficulty, state.secondsElapsed, state.moves);
    updateStats();
  }

  function startNewGame(difficultyName){
    state.difficulty = difficultyName || state.difficulty;
    const conf = DIFFICULTY[state.difficulty];
    state.deck = makeDeck(conf.pairs);
    state.flipped = [];
    state.matchedCount = 0;
    state.moves = 0;
    state.lockBoard = false;
    resetTimer();
    updateStats();
    renderBoard();
  }

  restartBtn.addEventListener('click', () => startNewGame(state.difficulty));
  difficultySelect.addEventListener('change', e => startNewGame(e.target.value));
  playAgain.addEventListener('click', () => {
    modal.classList.remove('show');
    modal.setAttribute('aria-hidden','true');
    startNewGame(state.difficulty);
  });
  closeModal.addEventListener('click', () => {
    modal.classList.remove('show');
    modal.setAttribute('aria-hidden','true');
  });

  window.addEventListener('keydown', e => {
    if (e.key === 'Escape' && modal.classList.contains('show')){
      modal.classList.remove('show');
      modal.setAttribute('aria-hidden','true');
    }
  });

  function responsiveAdjust(){
    const w = window.innerWidth;
    if (w < 420) boardEl.style.gridTemplateColumns = `repeat(3, minmax(70px, 1fr))`;
    else applyGridSize(DIFFICULTY[state.difficulty].cols);
  }
  window.addEventListener('resize', responsiveAdjust);

  startNewGame(state.difficulty);
  responsiveAdjust();
})();
