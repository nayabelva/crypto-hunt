/* ==================================================================
   CRYPTO HUNT — Game Interface Controller
   File   : game-ui.js  (Orang 2 + Timer & Time Penalty UI)

   File ini HANYA mengatur TAMPILAN (UI). Tidak ada pengecekan
   jawaban, perhitungan skor, atau fungsi cipher di sini — itu tugas
   game-logic.js dan cipher.js.

   API yang dipanggil oleh game-logic.js:
     GameUI.onSubmit(fn)
     GameUI.onHint(fn)
     GameUI.onNext(fn)
     GameUI.renderLevel({ level, totalLevels, mission, cipherText, shift, questionId })
     GameUI.updateTimer({ levelFormatted, totalFormatted, potentialPoints, ... })
     GameUI.triggerTimePenalty({ lostPoints, message, ... })
     GameUI.markCorrect({ plaintext, points, timeFormatted, message, nextLabel })
     GameUI.markWrong(message)
     GameUI.updateScore(n)
     GameUI.updateAttempts(n)
     GameUI.updateHints(n)
   ================================================================== */

(function () {
  'use strict';

  /* ---------------------------------------------------------------
     1. DATA TAMPILAN PER LEVEL (warna, label, nama metode)
     --------------------------------------------------------------- */
  var LEVEL_META = {
    1: { cls: 'easy',   diff: 'EASY',   method: 'CAESAR CIPHER' },
    2: { cls: 'medium', diff: 'MEDIUM', method: 'BINARY CODE'   },
    3: { cls: 'hard',   diff: 'HARD',   method: 'MORSE CODE'    }
  };
  var THEME_CLASSES = ['easy', 'medium', 'hard'];
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------------------------------------------------------------
     2. ELEMEN HTML
     --------------------------------------------------------------- */
  function byId(id) { return document.getElementById(id); }

  var el = {
    challenge:       byId('challenge'),
    intel:           byId('intel'),
    consoleTitle:    byId('consoleTitle'),
    levelNum:        byId('levelNum'),
    levelDiff:       byId('levelDiff'),
    levelTitle:      byId('levelTitle'),
    levelMission:    byId('levelMission'),
    timerStat:       byId('timerStat'),
    timerValue:      byId('timerValue'),
    timerPanel:      byId('timerPanel'),
    levelTimerText:  byId('levelTimerText'),
    totalTimerText:  byId('totalTimerText'),
    potentialPoints: byId('potentialPointsValue'),
    timerFill:       byId('timerProgressFill'),
    timerStatusText: byId('timerStatusText'),
    cipherBox:       byId('cipherBox'),
    cipherLabel:     byId('cipherLabel'),
    cipherText:      byId('cipherText'),
    copyBtn:         byId('copyBtn'),
    copyText:        byId('copyText'),
    hintBox:         byId('hintBox'),
    hintText:        byId('hintText'),
    form:            byId('answerForm'),
    inputWrap:       byId('inputWrap'),
    input:           byId('answerInput'),
    submitBtn:       byId('submitBtn'),
    hintBtn:         byId('hintBtn'),
    feedback:        byId('feedback'),
    feedbackText:    byId('feedbackText'),
    nextWrap:        byId('nextWrap'),
    nextSubtext:     byId('nextSubtext'),
    nextBtn:         byId('nextBtn'),
    nextLabel:       byId('nextLabel'),
    score:           byId('scoreValue'),
    attempts:        byId('attemptsValue'),
    hints:           byId('hintsValue'),
    caesarGrid:      byId('caesarGrid'),
    caesarShift:     byId('caesarShift'),
    previewBadge:    byId('previewBadge'),
    trackSteps:      document.querySelectorAll('.track-step'),
    intelBlocks:     document.querySelectorAll('[data-intel]')
  };

  var handlers = { submit: null, hint: null, next: null };
  var state = { level: 1, total: 3, solved: false };
  var scrambleTimer = null;

  /* ---------------------------------------------------------------
     3. FUNGSI BANTU
     --------------------------------------------------------------- */
  function pad(n) { return (n < 10 ? '0' : '') + n; }

  function replayAnimation(node, cls) {
    if (!node) return;
    node.classList.remove(cls);
    void node.offsetWidth; // paksa reflow
    node.classList.add(cls);
  }

  function setTheme(cls) {
    [el.challenge, el.intel].forEach(function (node) {
      node.classList.remove.apply(node.classList, THEME_CLASSES);
      node.classList.add(cls);
    });
  }

  function setCipherText(text) {
    if (scrambleTimer) { clearInterval(scrambleTimer); scrambleTimer = null; }
    el.cipherText.textContent = text;
    el.cipherText.classList.remove('is-solved');
    el.cipherText.classList.toggle('is-long', text.length > 22);
    el.cipherText.classList.toggle('is-very-long', text.length > 65);
  }

  // Efek "decrypt" — huruf acak berubah menjadi pesan asli
  function decryptEffect(finalText) {
    if (scrambleTimer) clearInterval(scrambleTimer);
    el.cipherText.classList.toggle('is-long', finalText.length > 22);
    el.cipherText.classList.remove('is-very-long');
    el.cipherText.classList.add('is-solved');

    if (reduceMotion) { el.cipherText.textContent = finalText; return; }

    var glyphs = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#$%&@';
    var frame = 0;
    var total = 24;
    scrambleTimer = setInterval(function () {
      var out = '';
      for (var i = 0; i < finalText.length; i++) {
        if (finalText[i] === ' ') { out += ' '; continue; }
        out += (i < (frame / total) * finalText.length)
          ? finalText[i]
          : glyphs[Math.floor(Math.random() * glyphs.length)];
      }
      el.cipherText.textContent = out;
      frame++;
      if (frame > total) {
        clearInterval(scrambleTimer);
        scrambleTimer = null;
        el.cipherText.textContent = finalText;
      }
    }, 40);
  }

  function popPoints(points) {
    var pop = document.createElement('span');
    pop.className = 'points-pop' + (points < 0 ? ' is-negative' : '');
    pop.textContent = (points > 0 ? '+' : '') + points + ' PTS';
    el.cipherBox.appendChild(pop);
    setTimeout(function () { pop.remove(); }, 1500);
  }

  function setStepStatus(step, status) {
    step.classList.remove('is-done', 'is-active', 'is-locked');
    step.classList.add('is-' + status);
    if (status === 'active') step.setAttribute('aria-current', 'step');
    else step.removeAttribute('aria-current');
  }

  function bumpNumber(node, value) {
    if (!node) return;
    node.textContent = value;
    replayAnimation(node, 'bump');
  }

  /* ---------------------------------------------------------------
     4. API PUBLIK — dipanggil oleh game-logic.js
     --------------------------------------------------------------- */
  var GameUI = {

    /** Menampilkan level baru dan me-reset form. */
    renderLevel: function (data) {
      data = data || {};
      var level = Number(data.level) || 1;
      var meta = LEVEL_META[level] || LEVEL_META[1];

      state.level = level;
      state.total = Number(data.totalLevels) || 3;
      state.solved = false;

      setTheme(meta.cls);
      var qTag = data.questionId ? (' · #' + String(data.questionId).toUpperCase()) : '';
      el.consoleTitle.textContent = 'root@cryptohunt:~/level-' + pad(level) + qTag;
      el.levelNum.textContent = 'LEVEL ' + pad(level) + ' / ' + pad(state.total);
      el.levelDiff.textContent = data.difficulty || meta.diff;
      el.levelTitle.textContent = data.method || meta.method;
      el.levelMission.textContent = data.mission || '';
      el.cipherLabel.textContent = data.cipherLabel || 'INTERCEPTED MESSAGE';
      setCipherText(data.cipherText || '');

      // reset tampilan
      GameUI.hideHint();
      GameUI.clearFeedback();
      GameUI.hideNext();
      GameUI.lockInput(false);
      GameUI.clearInput();
      GameUI.setHintEnabled(true);
      el.challenge.classList.remove('is-solved');
      el.inputWrap.classList.remove('is-wrong', 'is-correct');
      el.cipherBox.querySelectorAll('.points-pop').forEach(function (p) { p.remove(); });
      if (el.timerPanel) el.timerPanel.classList.remove('is-penalty-flash');

      // stepper level
      el.trackSteps.forEach(function (step) {
        var n = Number(step.getAttribute('data-level'));
        setStepStatus(step, n < level ? 'done' : (n === level ? 'active' : 'locked'));
      });

      // panel intel sesuai level
      el.intelBlocks.forEach(function (block) {
        block.hidden = Number(block.getAttribute('data-intel')) !== level;
      });
      if (level === 1) GameUI.renderCaesarTable(data.shift || 3);

      replayAnimation(el.challenge, 'is-entering');
      if (window.scrollY > 0) window.scrollTo(0, 0);
      GameUI.focusInput();
    },

    /** Memperbarui tampilan timer pengerjaan & indikator penalti waktu. */
    updateTimer: function (info) {
      if (!info) return;
      var status = info.status || 'safe';

      if (el.timerValue) el.timerValue.textContent = info.levelFormatted || '00:00';
      if (el.timerStat) el.timerStat.setAttribute('data-status', status);
      if (el.timerPanel) el.timerPanel.setAttribute('data-status', status);
      if (el.levelTimerText) el.levelTimerText.textContent = info.levelFormatted || '00:00';
      if (el.totalTimerText) el.totalTimerText.textContent = 'TOTAL ' + (info.totalFormatted || '00:00');

      if (el.potentialPoints) {
        var worthLabel = info.potentialPoints + ' PTS';
        if (el.potentialPoints.textContent !== worthLabel) {
          bumpNumber(el.potentialPoints, worthLabel);
        }
      }

      if (el.timerFill) {
        var pct = Math.min(100, Math.max(0, Number(info.progressPercent) || 0));
        el.timerFill.style.width = pct.toFixed(1) + '%';
      }

      if (el.timerStatusText) {
        if (status === 'solved') {
          el.timerStatusText.textContent = 'Solved in ' + info.levelFormatted + ' · Timer locked';
        } else if (!info.inPenaltyZone) {
          el.timerStatusText.textContent =
            'Safe zone · Penalty (−' + info.timePenaltyPerStep + ' pts) in ' + info.nextPenaltyFormatted;
        } else if (info.potentialPoints <= info.minPoints) {
          el.timerStatusText.textContent =
            'Time penalty active (' + info.timePenalties + 'x) · Minimum score (' + info.minPoints + ' pts) reached';
        } else {
          el.timerStatusText.textContent =
            'Time penalty: −' + info.timePenaltyPoints + ' pts (' + info.timePenalties + 'x) · Next in ' + info.nextPenaltyFormatted;
        }
      }
    },

    /** Efek visual saat interval penalti waktu (2m, 3m, 4m...) terlewati. */
    triggerTimePenalty: function (info) {
      info = info || {};
      if (el.timerPanel) replayAnimation(el.timerPanel, 'is-penalty-flash');
      if (el.timerStat) replayAnimation(el.timerStat, 'is-penalty-flash');
      if (info.lostPoints > 0) popPoints(-info.lostPoints);
      if (info.message) GameUI.showFeedback('warning', info.message);
    },

    /** Jawaban pemain (sudah di-trim & huruf besar). */
    getAnswer: function () {
      return el.input.value.trim().replace(/\s+/g, ' ').toUpperCase();
    },

    clearInput: function () { el.input.value = ''; },

    focusInput: function () {
      try { el.input.focus({ preventScroll: true }); } catch (e) { el.input.focus(); }
    },

    lockInput: function (locked) {
      el.input.disabled = !!locked;
      el.submitBtn.disabled = !!locked;
      if (locked) el.hintBtn.disabled = true;
    },

    /** type: 'success' | 'error' | 'warning' | 'info' */
    showFeedback: function (type, message) {
      el.feedback.setAttribute('data-type', type || 'info');
      el.feedbackText.textContent = message || '';
      el.feedback.hidden = false;
    },

    clearFeedback: function () {
      el.feedback.hidden = true;
      el.feedbackText.textContent = '';
    },

    showHint: function (text) {
      el.hintText.textContent = text || '';
      el.hintBox.hidden = false;
    },

    hideHint: function () {
      el.hintBox.hidden = true;
      el.hintText.textContent = '';
    },

    setHintEnabled: function (enabled) {
      el.hintBtn.disabled = !enabled;
    },

    /**
     * Jawaban benar.
     * opts: { plaintext, points, timeFormatted, message, nextLabel }
     */
    markCorrect: function (opts) {
      opts = opts || {};
      state.solved = true;
      GameUI.lockInput(true);
      el.inputWrap.classList.remove('is-wrong');
      el.inputWrap.classList.add('is-correct');
      el.challenge.classList.add('is-solved');

      if (opts.plaintext) decryptEffect(String(opts.plaintext).toUpperCase());
      if (opts.points) popPoints(opts.points);

      if (el.nextSubtext) {
        el.nextSubtext.textContent = opts.timeFormatted
          ? 'Message decrypted in ' + opts.timeFormatted + '.'
          : 'Message decrypted successfully.';
      }

      GameUI.showFeedback('success', opts.message || 'Correct! The message has been decrypted.');
      GameUI.setLevelStatus(state.level, 'done');
      GameUI.showNext(opts.nextLabel || (state.level >= state.total ? 'VIEW RESULTS' : 'NEXT LEVEL'));
    },

    /** Jawaban salah — input bergetar merah. */
    markWrong: function (message) {
      GameUI.showFeedback('error', message || 'Access denied. That is not the right message — try again.');
      replayAnimation(el.inputWrap, 'is-wrong');
      el.input.select();
    },

    showNext: function (label) {
      el.nextLabel.textContent = label || 'NEXT LEVEL';
      el.nextWrap.hidden = false;
      setTimeout(function () {
        try { el.nextBtn.focus({ preventScroll: true }); } catch (e) { el.nextBtn.focus(); }
      }, 50);
    },

    hideNext: function () { el.nextWrap.hidden = true; },

    updateScore:    function (n) { bumpNumber(el.score, n); },
    updateAttempts: function (n) { bumpNumber(el.attempts, n); },
    updateHints:    function (n) { bumpNumber(el.hints, n); },

    /** status: 'done' | 'active' | 'locked' */
    setLevelStatus: function (level, status) {
      el.trackSteps.forEach(function (step) {
        if (Number(step.getAttribute('data-level')) === Number(level)) setStepStatus(step, status);
      });
    },

    /** Tabel bantu Caesar: huruf terenkripsi → huruf asli. */
    renderCaesarTable: function (shift) {
      shift = ((Number(shift) || 0) % 26 + 26) % 26;
      el.caesarShift.textContent = shift;
      el.caesarGrid.innerHTML = '';
      for (var i = 0; i < 26; i++) {
        var li = document.createElement('li');
        var cipher = document.createElement('b');
        var arrow = document.createElement('i');
        cipher.textContent = String.fromCharCode(65 + i);
        arrow.textContent = '→';
        li.appendChild(cipher);
        li.appendChild(arrow);
        li.appendChild(document.createTextNode(String.fromCharCode(65 + (i - shift + 26) % 26)));
        el.caesarGrid.appendChild(li);
      }
    },

    /* --- pendaftaran event untuk game-logic.js --- */
    onSubmit: function (fn) { handlers.submit = fn; },
    onHint:   function (fn) { handlers.hint = fn; },
    onNext:   function (fn) { handlers.next = fn; },

    /** Level yang sedang tampil (read-only). */
    getCurrentLevel: function () { return state.level; }
  };

  window.GameUI = GameUI;

  /* ---------------------------------------------------------------
     5. EVENT LISTENER TAMPILAN
     --------------------------------------------------------------- */
  el.form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (state.solved) return;

    var answer = GameUI.getAnswer();
    if (!answer) {
      GameUI.showFeedback('info', 'Type your decoded message first.');
      GameUI.focusInput();
      return;
    }
    if (handlers.submit) handlers.submit(answer);
  });

  el.hintBtn.addEventListener('click', function () {
    if (handlers.hint) handlers.hint();
  });

  el.nextBtn.addEventListener('click', function () {
    if (handlers.next) handlers.next();
  });

  // hapus tanda merah saat pemain mulai mengetik lagi
  el.input.addEventListener('input', function () {
    el.inputWrap.classList.remove('is-wrong');
    var fbType = el.feedback.getAttribute('data-type');
    if (fbType !== 'success' && fbType !== 'warning') GameUI.clearFeedback();
  });

  // salin pesan rahasia
  el.copyBtn.addEventListener('click', function () {
    var text = el.cipherText.textContent;
    var done = function () {
      el.copyBtn.classList.add('copied');
      el.copyText.textContent = 'COPIED';
      setTimeout(function () {
        el.copyBtn.classList.remove('copied');
        el.copyText.textContent = 'COPY';
      }, 1400);
    };
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(done, function () {});
    } else {
      var tmp = document.createElement('textarea');
      tmp.value = text;
      tmp.style.position = 'fixed';
      tmp.style.opacity = '0';
      document.body.appendChild(tmp);
      tmp.select();
      try { document.execCommand('copy'); done(); } catch (err) { /* abaikan */ }
      tmp.remove();
    }
  });

  // isi tabel Caesar default
  GameUI.renderCaesarTable(3);

  /* ===============================================================
     6. PREVIEW MODE (hanya jika game-logic.js belum dipasang)
     =============================================================== */
  window.addEventListener('load', function () {
    if (handlers.submit) return;

    var levels = [
      {
        level: 1, shift: 3, questionId: 'c01',
        mission: 'Every letter was shifted 3 positions forward in the alphabet. Shift each letter back by 3 to reveal the original message.',
        cipherText: 'PHHW DW GDZQ',
        hint: 'P → M, H → E, W → T. The first word is MEET.',
        answer: 'MEET AT DAWN'
      },
      {
        level: 2, questionId: 'b01',
        mission: 'Each group of 8 bits is one ASCII character (00100000 = SPACE). Convert every byte into a number, then into its letter.',
        cipherText: '01001111 01010000 01000101 01001110 00100000 01010000 01001111 01010010 01010100',
        hint: '01001111 = 79 = O. First word is OPEN.',
        answer: 'OPEN PORT'
      },
      {
        level: 3, questionId: 'm01',
        mission: 'This message is hidden in dots and dashes. Letters are separated by spaces and words by a slash ( / ).',
        cipherText: '-.-. .-. -.-- .--. - --- / .... ..- -. -',
        hint: '-.-. = C, .-. = R. It is the title of this game!',
        answer: 'CRYPTO HUNT'
      }
    ];
    var index = 0, score = 0, attempts = 0, hints = 0;

    el.previewBadge.hidden = false;

    function load() {
      GameUI.renderLevel(Object.assign({ totalLevels: levels.length }, levels[index]));
    }

    GameUI.onSubmit(function (answer) {
      attempts++;
      GameUI.updateAttempts(attempts);
      if (answer === levels[index].answer) {
        score += 100;
        GameUI.updateScore(score);
        var last = index === levels.length - 1;
        GameUI.markCorrect({
          plaintext: levels[index].answer,
          points: 100,
          nextLabel: last ? 'PLAY AGAIN' : 'NEXT LEVEL',
          message: last
            ? 'All levels cleared! Final score: ' + score + '.'
            : 'Correct! The message has been decrypted.'
        });
      } else {
        GameUI.markWrong();
      }
    });

    GameUI.onHint(function () {
      hints++;
      GameUI.updateHints(hints);
      GameUI.showHint(levels[index].hint);
      GameUI.setHintEnabled(false);
    });

    GameUI.onNext(function () {
      if (index < levels.length - 1) {
        index++;
      } else {
        index = 0; score = 0; attempts = 0; hints = 0;
        GameUI.updateScore(0); GameUI.updateAttempts(0); GameUI.updateHints(0);
      }
      load();
    });

    load();
  });
})();
