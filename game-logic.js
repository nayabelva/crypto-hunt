/* =====================================================================
   CRYPTO HUNT: The Secret Code Challenge
   game-logic.js - GAME LOGIC

   Urutan script di game.html:
   cipher.js -> questions.js -> audio.js -> game-ui.js -> game-logic.js
   ===================================================================== */

(function () {
  'use strict';

  if (!window.GameUI) {
    console.error('[game-logic] GameUI tidak ditemukan. Pastikan game-ui.js dimuat sebelum game-logic.js.');
    return;
  }

  var UI = window.GameUI;

  /* -------------------------------------------------------------------
     KONFIGURASI
     ------------------------------------------------------------------- */
  var CONFIG = {
    basePoints: 100,
    wrongPenalty: 10,
    hintPenalty: 20,
    timeGraceSeconds: 120,
    timeIntervalSeconds: 60,
    timePenalty: 10,
    minPoints: 20,
    resultPage: 'result.html',
    storageKey: 'cryptoHuntResult',
    recentKey: 'cryptoHuntRecentQuestions'
  };

  /* -------------------------------------------------------------------
     TEMPLATE LEVEL
     ------------------------------------------------------------------- */
  var LEVEL_SPECS = [
    {
      level: 1,
      name: 'Easy',
      method: 'Caesar Cipher',
      buildMission: function (q) {
        var shift = q.shift || 3;
        return 'Every letter was shifted ' + shift + ' positions forward in the alphabet. ' +
          'Shift each letter back by ' + shift + ' to reveal the original message.';
      },
      encode: function (text, q) {
        return window.Cipher.caesarEncrypt(text, q.shift || 3);
      }
    },
    {
      level: 2,
      name: 'Medium',
      method: 'Binary Code',
      buildMission: function () {
        return 'Each group of 8 bits is one ASCII character (00100000 = SPACE). ' +
          'Convert every byte into a number, then match it to a letter.';
      },
      encode: function (text) {
        return window.Cipher.textToBinary(text);
      }
    },
    {
      level: 3,
      name: 'Hard',
      method: 'Morse Code',
      buildMission: function () {
        return 'This message is hidden in dots and dashes. Letters are separated by spaces and words by a slash ( / ).';
      },
      encode: function (text) {
        return window.Cipher.textToMorse(text);
      }
    }
  ];

  /* -------------------------------------------------------------------
     FALLBACK BANK SOAL
     ------------------------------------------------------------------- */
  var FALLBACK_QUESTIONS = {
    '1': {
      id: 'c01',
      plaintext: 'MEET AT DAWN',
      shift: 3,
      fallbackCipher: 'PHHW DW GDZQ',
      hints: [
        'Every letter was shifted forward by 3. The decoded message has 3 words (4, 2, and 4 letters).',
        'Shift each letter back by 3 using the decode table on the right: P → M, H → E, W → T.',
        'The first word is MEET, and the full phrase is a classic rendezvous time at sunrise.'
      ]
    },
    '2': {
      id: 'b01',
      plaintext: 'OPEN PORT',
      fallbackCipher: '01001111 01010000 01000101 01001110 00100000 01010000 01001111 01010010 01010100',
      hints: [
        'There are 9 bytes: 2 words (4 and 4 letters) separated by 00100000 (ASCII 32 = SPACE).',
        'First byte: 01001111 = 79 = O. Second byte: 01010000 = 80 = P.',
        'The first word is OPEN, and the second word is a 4-letter networking endpoint starting with P.'
      ]
    },
    '3': {
      id: 'm01',
      plaintext: 'CRYPTO HUNT',
      fallbackCipher: '-.-. .-. -.-- .--. - --- / .... ..- -. -',
      hints: [
        'The message has 2 words separated by a slash ( / ): 6 letters and 4 letters.',
        'Match each pattern in the Morse alphabet: -.-. = C, .-. = R at the start, and - = T at the end.',
        'The first word is CRYPTO — the full phrase is the title of this game!'
      ]
    }
  };

  /* -------------------------------------------------------------------
     STATE GAME & TIMER
     ------------------------------------------------------------------- */
  var sessionLevels = [];
  var state;
  var timerId = null;

  function createInitialState() {
    return {
      currentLevel: 0,
      totalScore: 0,
      wrongAttempts: 0,
      hintsUsed: 0,
      timePenalties: 0,
      levelStartTime: 0,
      levelElapsed: 0,
      completedTime: 0,
      totalAttempts: 0,
      totalHints: 0,
      levelSolved: false,
      results: []
    };
  }

  /* -------------------------------------------------------------------
     HELPER UMUM
     ------------------------------------------------------------------- */
  function getLevel() {
    return sessionLevels[state.currentLevel];
  }

  function normalize(text) {
    return String(text).trim().replace(/\s+/g, ' ').toUpperCase();
  }

  function formatTime(totalSeconds) {
    var sec = Math.max(0, Math.floor(Number(totalSeconds) || 0));
    var mins = Math.floor(sec / 60);
    var rem = sec % 60;
    return (mins < 10 ? '0' : '') + mins + ':' + (rem < 10 ? '0' : '') + rem;
  }

  function playSfx(name) {
    if (window.CryptoAudio && typeof window.CryptoAudio.playSfx === 'function') {
      window.CryptoAudio.playSfx(name);
    }
  }

  function getCipherText(level) {
    try {
      if (window.Cipher) {
        var result = level.encode(level.plaintext, level);
        if (typeof result === 'string' && result.length > 0) return result;
      }
    } catch (e) {
      console.warn('[game-logic] Cipher belum siap, memakai teks cadangan.', e);
    }

    return level.fallbackCipher;
  }

  /* -------------------------------------------------------------------
     MEMBANGUN LEVEL DARI BANK SOAL
     ------------------------------------------------------------------- */
  function buildSessionLevels(bank) {
    var picked = (window.QuestionBank &&
      typeof window.QuestionBank.pickSessionQuestions === 'function')
      ? window.QuestionBank.pickSessionQuestions(bank, CONFIG.recentKey)
      : FALLBACK_QUESTIONS;

    return LEVEL_SPECS.map(function (spec) {
      var key = String(spec.level);
      var q = (picked && picked[key]) || FALLBACK_QUESTIONS[key];

      return {
        level: spec.level,
        name: spec.name,
        method: spec.method,
        questionId: q.id,
        shift: q.shift || 3,
        plaintext: q.plaintext,
        fallbackCipher: q.fallbackCipher,
        mission: spec.buildMission(q),
        encode: spec.encode,
        hints: Array.isArray(q.hints) ? q.hints.slice() : []
      };
    });
  }

  /* -------------------------------------------------------------------
     SISTEM SKOR
     ------------------------------------------------------------------- */
  function computeTimePenalties(elapsedSeconds) {
    if (elapsedSeconds < CONFIG.timeGraceSeconds) return 0;

    return 1 + Math.floor(
      (elapsedSeconds - CONFIG.timeGraceSeconds) / CONFIG.timeIntervalSeconds
    );
  }

  function calculateLevelPoints(overrideTimePenalties) {
    var tPen = overrideTimePenalties !== undefined
      ? overrideTimePenalties
      : state.timePenalties;

    var points = CONFIG.basePoints
      - state.wrongAttempts * CONFIG.wrongPenalty
      - state.hintsUsed * CONFIG.hintPenalty
      - tPen * CONFIG.timePenalty;

    return Math.max(points, CONFIG.minPoints);
  }

  function maxScore() {
    return sessionLevels.length * CONFIG.basePoints;
  }

  function getRank(score) {
    var percent = maxScore() ? (score / maxScore()) * 100 : 0;

    if (percent >= 90) return 'Master Hacker';
    if (percent >= 70) return 'Elite Cryptanalyst';
    if (percent >= 50) return 'Code Breaker';

    return 'Script Kiddie';
  }

  /* -------------------------------------------------------------------
     TIMER
     ------------------------------------------------------------------- */
  function stopLevelTimer() {
    if (timerId !== null) {
      clearInterval(timerId);
      timerId = null;
    }
  }

  function buildTimerSnapshot() {
    var elapsed = state.levelElapsed;
    var totalElapsed = state.completedTime + elapsed;
    var grace = CONFIG.timeGraceSeconds;
    var interval = CONFIG.timeIntervalSeconds;
    var potential = calculateLevelPoints();
    var inPenaltyZone = elapsed >= grace;
    var nextPenaltyIn;
    var progressPercent;

    if (!inPenaltyZone) {
      nextPenaltyIn = grace - elapsed;
      progressPercent = Math.min(100, (elapsed / grace) * 100);
    } else {
      var intoInterval = (elapsed - grace) % interval;
      nextPenaltyIn = interval - intoInterval;
      progressPercent = Math.min(100, (intoInterval / interval) * 100);
    }

    var status = 'safe';

    if (state.levelSolved) {
      status = 'solved';
    } else if (inPenaltyZone) {
      status = 'penalty';
    } else if (nextPenaltyIn <= 30) {
      status = 'warning';
    }

    return {
      levelSeconds: elapsed,
      levelFormatted: formatTime(elapsed),
      totalSeconds: totalElapsed,
      totalFormatted: formatTime(totalElapsed),
      graceSeconds: grace,
      intervalSeconds: interval,
      nextPenaltyIn: nextPenaltyIn,
      nextPenaltyFormatted: formatTime(nextPenaltyIn),
      timePenalties: state.timePenalties,
      timePenaltyPoints: state.timePenalties * CONFIG.timePenalty,
      timePenaltyPerStep: CONFIG.timePenalty,
      potentialPoints: potential,
      basePoints: CONFIG.basePoints,
      minPoints: CONFIG.minPoints,
      inPenaltyZone: inPenaltyZone,
      progressPercent: progressPercent,
      status: status
    };
  }

  function syncTimerUI() {
    if (typeof UI.updateTimer === 'function') {
      UI.updateTimer(buildTimerSnapshot());
    }
  }

  function tickTimer() {
    if (!state || state.levelSolved) return;

    var elapsed = Math.floor((Date.now() - state.levelStartTime) / 1000);

    if (elapsed === state.levelElapsed) return;

    state.levelElapsed = elapsed;

    var expectedPenalties = computeTimePenalties(elapsed);

    if (expectedPenalties > state.timePenalties) {
      var beforePoints = calculateLevelPoints(state.timePenalties);

      state.timePenalties = expectedPenalties;

      var afterPoints = calculateLevelPoints(state.timePenalties);
      var actualLoss = beforePoints - afterPoints;
      var minReached = afterPoints <= CONFIG.minPoints;

      playSfx('penalty');

      var msg = actualLoss > 0
        ? 'Time penalty (' + formatTime(elapsed) + '): -' + actualLoss +
          ' pts! Level worth ' + afterPoints + ' pts. Next penalty in 1 min.'
        : 'Time interval reached (' + formatTime(elapsed) +
          ') — minimum level score (' + CONFIG.minPoints + ' pts) already reached.';

      if (typeof UI.triggerTimePenalty === 'function') {
        UI.triggerTimePenalty({
          lostPoints: actualLoss,
          totalTimePenalty: state.timePenalties * CONFIG.timePenalty,
          timePenalties: state.timePenalties,
          potentialPoints: afterPoints,
          minReached: minReached,
          elapsedFormatted: formatTime(elapsed),
          message: msg
        });
      } else {
        UI.showFeedback('info', msg);
      }
    }

    syncTimerUI();
  }

  function startLevelTimer() {
    stopLevelTimer();

    state.levelStartTime = Date.now();
    state.levelElapsed = 0;
    state.timePenalties = 0;

    syncTimerUI();

    timerId = setInterval(tickTimer, 250);
  }

  /* -------------------------------------------------------------------
     TAMPILKAN LEVEL
     ------------------------------------------------------------------- */
  function loadLevel() {
    var level = getLevel();

    var totalPool = (window.QuestionBank &&
      typeof window.QuestionBank.getTotalQuestionCount === 'function')
      ? window.QuestionBank.getTotalQuestionCount()
      : 36;

    UI.renderLevel({
      level: level.level,
      totalLevels: sessionLevels.length,
      difficulty: level.name.toUpperCase(),
      method: level.method.toUpperCase(),
      mission: level.mission,
      cipherText: getCipherText(level),
      shift: level.shift,
      questionId: level.questionId,
      poolSize: totalPool
    });

    UI.updateScore(state.totalScore);
    UI.updateAttempts(state.totalAttempts);
    UI.updateHints(state.totalHints);

    startLevelTimer();
  }

  /* -------------------------------------------------------------------
     CEK JAWABAN
     ------------------------------------------------------------------- */
  function handleSubmit(answer) {
    if (!state || state.levelSolved) return;

    tickTimer();

    var level = getLevel();

    state.totalAttempts++;

    UI.updateAttempts(state.totalAttempts);

    if (normalize(answer) === normalize(level.plaintext)) {
      handleCorrect();
    } else {
      handleWrong();
    }
  }

  function handleCorrect() {
    stopLevelTimer();

    var level = getLevel();
    var points = calculateLevelPoints();
    var levelTime = state.levelElapsed;

    state.levelSolved = true;
    state.totalScore += points;
    state.completedTime += levelTime;

    state.results.push({
      level: level.level,
      name: level.name,
      method: level.method,
      questionId: level.questionId,
      plaintext: level.plaintext,
      shift: level.level === 1 ? level.shift : undefined,
      points: points,
      attempts: state.wrongAttempts + 1,
      hints: state.hintsUsed,
      timeSeconds: levelTime,
      timeFormatted: formatTime(levelTime),
      timePenalties: state.timePenalties,
      timePenaltyPoints: state.timePenalties * CONFIG.timePenalty
    });

    syncTimerUI();
    UI.updateScore(state.totalScore);

    var isFinal = state.currentLevel === sessionLevels.length - 1;

    playSfx(isFinal ? 'complete' : 'correct');

    var detail = 'Correct! Decrypted in ' + formatTime(levelTime) +
      '. +' + points + ' points.';

    if (state.timePenalties > 0) {
      detail += ' (Includes ' + state.timePenalties + 'x time penalty)';
    }

    UI.markCorrect({
      plaintext: level.plaintext,
      points: points,
      timeFormatted: formatTime(levelTime),
      message: detail
    });
  }

  function handleWrong() {
    state.wrongAttempts++;

    playSfx('wrong');
    syncTimerUI();

    UI.markWrong(
      'Access denied (-' + CONFIG.wrongPenalty +
      ' pts). That is not the right message — try again.'
    );
  }

  /* -------------------------------------------------------------------
     SISTEM HINT
     ------------------------------------------------------------------- */
  function handleHint() {
    if (!state || state.levelSolved) return;

    var level = getLevel();

    if (state.hintsUsed >= level.hints.length) {
      UI.setHintEnabled(false);
      return;
    }

    var text = level.hints[state.hintsUsed];

    state.hintsUsed++;
    state.totalHints++;

    playSfx('hint');
    syncTimerUI();

    UI.showHint('(' + state.hintsUsed + '/' + level.hints.length + ') ' + text);

    UI.updateHints(state.totalHints);

    UI.showFeedback(
      'info',
      'Hint unlocked (-' + CONFIG.hintPenalty +
      ' pts). Potential score for this level: ' +
      calculateLevelPoints() + ' pts.'
    );

    if (state.hintsUsed >= level.hints.length) {
      UI.setHintEnabled(false);
    }
  }

  /* -------------------------------------------------------------------
     PERPINDAHAN LEVEL
     ------------------------------------------------------------------- */
  function handleNext() {
    if (!state || !state.levelSolved) return;

    if (state.currentLevel < sessionLevels.length - 1) {
      state.currentLevel++;
      state.wrongAttempts = 0;
      state.hintsUsed = 0;
      state.timePenalties = 0;
      state.levelSolved = false;

      loadLevel();
    } else {
      finishGame();
    }
  }

  /* -------------------------------------------------------------------
     SELESAI GAME -> RESULT PAGE
     ------------------------------------------------------------------- */
  function finishGame() {
    stopLevelTimer();

    var totalTimeSeconds = state.results.reduce(function (sum, r) {
      return sum + (r.timeSeconds || 0);
    }, 0);

    var totalTimePenalties = state.results.reduce(function (sum, r) {
      return sum + (r.timePenalties || 0);
    }, 0);

    var playerName = window.CryptoHuntPlayerName || 'AGENT';

    try {
      playerName = localStorage.getItem('cryptoHuntPlayerName') ||
        window.CryptoHuntPlayerName ||
        'AGENT';
    } catch (e) {
      console.warn('[game-logic] Tidak dapat membaca nama pemain dari localStorage.');
    }

    var submissionId;

    try {
      submissionId = (window.crypto && typeof window.crypto.randomUUID === 'function')
        ? window.crypto.randomUUID()
        : 'ch-' + Date.now() + '-' + Math.random().toString(16).slice(2);
    } catch (e) {
      submissionId = 'ch-' + Date.now() + '-' + Math.random().toString(16).slice(2);
    }

    var summary = {
      submissionId: submissionId,
      playerName: playerName,
      totalScore: state.totalScore,
      maxScore: maxScore(),
      rank: getRank(state.totalScore),
      totalTimeSeconds: totalTimeSeconds,
      totalTimeFormatted: formatTime(totalTimeSeconds),
      totalTimePenalties: totalTimePenalties,
      levels: state.results,
      totalAttempts: state.results.reduce(function (sum, r) {
        return sum + r.attempts;
      }, 0),
      totalHints: state.results.reduce(function (sum, r) {
        return sum + r.hints;
      }, 0),
      completedAt: new Date().toISOString()
    };

    try {
      localStorage.setItem(CONFIG.storageKey, JSON.stringify(summary));
    } catch (e) {
      console.error('[game-logic] Gagal menyimpan hasil ke localStorage', e);
    }

    window.location.href = CONFIG.resultPage;
  }

  /* -------------------------------------------------------------------
     MULAI GAME
     ------------------------------------------------------------------- */
  function initSession(bank) {
    stopLevelTimer();

    sessionLevels = buildSessionLevels(bank);
    state = createInitialState();

    try {
      localStorage.removeItem(CONFIG.storageKey);
    } catch (e) {
      // Abaikan jika localStorage tidak tersedia.
    }

    loadLevel();
  }

  function startGame() {
    if (window.QuestionBank &&
        typeof window.QuestionBank.load === 'function') {
      window.QuestionBank.load('questions.json')
        .then(initSession)
        .catch(function (error) {
          console.error('[game-logic] Gagal memuat questions.json. Menggunakan fallback.', error);
          initSession(null);
        });
    } else {
      initSession(null);
    }
  }

  /* -------------------------------------------------------------------
     HUBUNGKAN KE UI
     ------------------------------------------------------------------- */
  UI.onSubmit(handleSubmit);
  UI.onHint(handleHint);
  UI.onNext(handleNext);

  window.addEventListener('beforeunload', stopLevelTimer);

  /* -------------------------------------------------------------------
     PLAYER NAME REGISTRATION
     Game hanya dimulai setelah nama diisi.
     ------------------------------------------------------------------- */
  var nameScreen = document.getElementById('nameScreen');
  var nameForm = document.getElementById('nameForm');
  var nameInput = document.getElementById('playerNameInput');
  var nameError = document.getElementById('nameError');

  if (nameScreen && nameForm && nameInput) {
    // Pastikan layar registrasi tampil saat halaman dibuka.
    nameScreen.hidden = false;

    nameForm.addEventListener('submit', function (e) {
      e.preventDefault();

      var playerName = nameInput.value.trim();

      if (!playerName) {
        if (nameError) {
          nameError.textContent = 'Please enter your codename!';
          nameError.hidden = false;
        }

        nameInput.focus();
        return;
      }

      // Simpan nama pemain.
      try {
        localStorage.setItem('cryptoHuntPlayerName', playerName);
      } catch (e) {
        console.warn('[game-logic] Tidak dapat menyimpan nama pemain.');
      }

      window.CryptoHuntPlayerName = playerName;

      // Update nama pemain pada tampilan game.
      var display = document.getElementById('playerNameDisplay');

      if (display) {
        display.textContent = 'PLAYER: ' + playerName;
      }

      // Sembunyikan pesan error.
      if (nameError) {
        nameError.hidden = true;
      }

      // Tutup layar registrasi.
      nameScreen.hidden = true;

      // Game baru dimulai setelah nama berhasil dimasukkan.
      startGame();
    });

    nameInput.addEventListener('input', function () {
      if (nameError) {
        nameError.hidden = true;
      }
    });

  } else {
    // Jangan mulai game diam-diam jika elemen registrasi tidak ada.
    console.error(
      '[game-logic] Elemen registrasi nama tidak ditemukan. Periksa ID pada game.html.'
    );
  }

  /* -------------------------------------------------------------------
     EKSPOR UNTUK TESTING
     ------------------------------------------------------------------- */
  window.CryptoHuntGame = {
    restart: startGame,
    getState: function () { return state; },
    getLevels: function () { return sessionLevels; },
    formatTime: formatTime,
    computeTimePenalties: computeTimePenalties,
    CONFIG: CONFIG
  };

})();