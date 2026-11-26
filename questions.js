/* =====================================================================
   CRYPTO HUNT: The Secret Code Challenge
   questions.js  -  QUESTION BANK & RANDOM SELECTOR

   Mengelola kamus (dictionary) soal multi-kata (2-3 kata) untuk setiap
   level cipher:
     - Saat dibuka lewat server HTTP/HTTPS -> otomatis memuat `questions.json`
     - Saat dibuka langsung lewat file://  -> memakai salinan dictionary
       bawaan di file ini agar tetap berjalan 100% offline tanpa error CORS.

   Pemilihan soal acak memakai riwayat di localStorage supaya setiap kali
   pemain mengulang permainan, soal yang muncul selalu berbeda (1 soal per
   level) hingga seluruh bank soal terpakai.
   ===================================================================== */

(function (root) {
  'use strict';

  var DEFAULT_STORAGE_KEY = 'cryptoHuntRecentQuestions';

  /* -------------------------------------------------------------------
     DICTIONARY CADANGAN (sinkron dengan questions.json)
     ------------------------------------------------------------------- */
  var DEFAULT_BANK = {
    version: '1.0',
    levels: {
      '1': {
        level: 1,
        name: 'Easy',
        method: 'Caesar Cipher',
        questions: [
          {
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
          {
            id: 'c02',
            plaintext: 'BREAK THE CODE',
            shift: 3,
            fallbackCipher: 'EUHDN WKH FRGH',
            hints: [
              'Every letter was shifted forward by 3. The decoded message has 3 words (5, 3, and 4 letters).',
              'Shift each letter back by 3: E → B, U → R, H → E. The middle word WKH decodes to THE.',
              'The first word is BREAK, and the last word is what cryptanalysts crack (starts with C).'
            ]
          },
          {
            id: 'c03',
            plaintext: 'SECRET AGENT',
            shift: 4,
            fallbackCipher: 'WIGVIX EKIRX',
            hints: [
              'Every letter was shifted forward by 4. The decoded message has 2 words (6 and 5 letters).',
              'Shift each letter back by 4 using the decode table: W → S, I → E, G → C.',
              'The first word is SECRET, and the second word refers to an undercover spy.'
            ]
          },
          {
            id: 'c04',
            plaintext: 'CYBER DEFENSE',
            shift: 5,
            fallbackCipher: 'HDGJW IJKJSXJ',
            hints: [
              'Every letter was shifted forward by 5. The decoded message has 2 words (5 and 7 letters).',
              'Shift each letter back by 5: H → C, D → Y (wraps around A to Z), G → B.',
              'The first word is CYBER, and the second word means protection against attacks.'
            ]
          },
          {
            id: 'c05',
            plaintext: 'UNLOCK THE VAULT',
            shift: 3,
            fallbackCipher: 'XQORFN WKH YDXOW',
            hints: [
              'Every letter was shifted forward by 3. The decoded message has 3 words (6, 3, and 5 letters).',
              'Shift each letter back by 3: X → U, Q → N, O → L. The middle word WKH is THE.',
              'The first word is UNLOCK, and the last word is a secure storage room starting with V.'
            ]
          },
          {
            id: 'c06',
            plaintext: 'HIDDEN MESSAGE',
            shift: 4,
            fallbackCipher: 'LMHHIR QIWWEKI',
            hints: [
              'Every letter was shifted forward by 4. The decoded message has 2 words (6 and 7 letters).',
              'Shift each letter back by 4: L → H, M → I, H → D. Notice the double H becomes double D.',
              'The first word is HIDDEN, and the second word is what you are trying to read (starts with M).'
            ]
          },
          {
            id: 'c07',
            plaintext: 'SECURE NETWORK',
            shift: 3,
            fallbackCipher: 'VHFXUH QHWZRUN',
            hints: [
              'Every letter was shifted forward by 3. The decoded message has 2 words (6 and 7 letters).',
              'Shift each letter back by 3: V → S, H → E, F → C. The second word starts with Q → N.',
              'The first word is SECURE, and the second word describes connected computers.'
            ]
          },
          {
            id: 'c08',
            plaintext: 'FIND THE KEY',
            shift: 5,
            fallbackCipher: 'KNSI YMJ PJD',
            hints: [
              'Every letter was shifted forward by 5. The decoded message has 3 words (4, 3, and 3 letters).',
              'Shift each letter back by 5: K → F, N → I, S → N, I → D. And YMJ becomes THE.',
              'The first two words are FIND THE, and the last 3-letter word unlocks a cipher.'
            ]
          },
          {
            id: 'c09',
            plaintext: 'ACCESS GRANTED',
            shift: 2,
            fallbackCipher: 'CEEGUU ITCPVGF',
            hints: [
              'Every letter was shifted forward by 2. The decoded message has 2 words (6 and 7 letters).',
              'Shift each letter back by 2: C → A, E → C, G → E. Notice EE becomes CC and UU becomes SS.',
              'The first word is ACCESS — it is the classic hacker terminal success message.'
            ]
          },
          {
            id: 'c10',
            plaintext: 'GUARD THE GATE',
            shift: 4,
            fallbackCipher: 'KYEVH XLI KEXI',
            hints: [
              'Every letter was shifted forward by 4. The decoded message has 3 words (5, 3, and 4 letters).',
              'Shift each letter back by 4: K → G, Y → U, E → A. The middle word XLI decodes to THE.',
              'The first word is GUARD, and the last 4-letter word is an entry point starting with G.'
            ]
          },
          {
            id: 'c11',
            plaintext: 'SHADOW PROTOCOL',
            shift: 3,
            fallbackCipher: 'VKDGRZ SURWRFRO',
            hints: [
              'Every letter was shifted forward by 3. The decoded message has 2 words (6 and 8 letters).',
              'Shift each letter back by 3: V → S, K → H, D → A. The second word starts with S → P.',
              'The first word is SHADOW, and the second word is an 8-letter networking ruleset.'
            ]
          },
          {
            id: 'c12',
            plaintext: 'CRACK THE CIPHER',
            shift: 6,
            fallbackCipher: 'IXGIQ ZNK IOVNKX',
            hints: [
              'Every letter was shifted forward by 6. The decoded message has 3 words (5, 3, and 6 letters).',
              'Shift each letter back by 6: I → C, X → R, G → A. The middle word ZNK decodes to THE.',
              'The first word is CRACK, and the last word is another name for an encryption code (starts with C).'
            ]
          }
        ]
      },
      '2': {
        level: 2,
        name: 'Medium',
        method: 'Binary Code',
        questions: [
          {
            id: 'b01',
            plaintext: 'OPEN PORT',
            fallbackCipher: '01001111 01010000 01000101 01001110 00100000 01010000 01001111 01010010 01010100',
            hints: [
              'There are 9 bytes: 2 words (4 and 4 letters) separated by 00100000 (ASCII 32 = SPACE).',
              'First byte: 01001111 = 64 + 8 + 4 + 2 + 1 = 79 = O. Second byte: 01010000 = 64 + 16 = 80 = P.',
              'The first word is OPEN, and the second word is a 4-letter networking endpoint starting with P.'
            ]
          },
          {
            id: 'b02',
            plaintext: 'SAFE KEY',
            fallbackCipher: '01010011 01000001 01000110 01000101 00100000 01001011 01000101 01011001',
            hints: [
              'There are 8 bytes: 2 words (4 and 3 letters) separated by 00100000 (ASCII 32 = SPACE).',
              'First byte: 01010011 = 64 + 16 + 2 + 1 = 83 = S. Second byte: 01000001 = 64 + 1 = 65 = A.',
              'The first word is SAFE, and the second 3-letter word unlocks encryption (starts with K).'
            ]
          },
          {
            id: 'b03',
            plaintext: 'RUN CODE',
            fallbackCipher: '01010010 01010101 01001110 00100000 01000011 01001111 01000100 01000101',
            hints: [
              'There are 8 bytes: 2 words (3 and 4 letters) separated by 00100000 (ASCII 32 = SPACE).',
              'First byte: 01010010 = 64 + 16 + 2 = 82 = R. Second byte: 01010101 = 64 + 16 + 4 + 1 = 85 = U.',
              'The first word is RUN, and the second 4-letter word is what programmers write (starts with C).'
            ]
          },
          {
            id: 'b04',
            plaintext: 'FIX BUG NOW',
            fallbackCipher: '01000110 01001001 01011000 00100000 01000010 01010101 01000111 00100000 01001110 01001111 01010111',
            hints: [
              'There are 11 bytes: 3 words (3, 3, and 3 letters) separated by 00100000 (ASCII 32 = SPACE).',
              'First byte: 01000110 = 64 + 4 + 2 = 70 = F. Second byte: 01001001 = 64 + 8 + 1 = 73 = I.',
              'The first word is FIX — it is an urgent command to patch a software error immediately.'
            ]
          },
          {
            id: 'b05',
            plaintext: 'GET ROOT',
            fallbackCipher: '01000111 01000101 01010100 00100000 01010010 01001111 01001111 01010100',
            hints: [
              'There are 8 bytes: 2 words (3 and 4 letters) separated by 00100000 (ASCII 32 = SPACE).',
              'First byte: 01000111 = 64 + 4 + 2 + 1 = 71 = G. Second byte: 01000101 = 64 + 4 + 1 = 69 = E.',
              'The first word is GET, and the second word is the Linux superuser account (starts with R).'
            ]
          },
          {
            id: 'b06',
            plaintext: 'SEND DATA',
            fallbackCipher: '01010011 01000101 01001110 01000100 00100000 01000100 01000001 01010100 01000001',
            hints: [
              'There are 9 bytes: 2 words (4 and 4 letters) separated by 00100000 (ASCII 32 = SPACE).',
              'First byte: 01010011 = 64 + 16 + 2 + 1 = 83 = S. Notice 01000100 = 68 = D appears twice.',
              'The first word is SEND, and the second 4-letter word is information transmitted over a network.'
            ]
          },
          {
            id: 'b07',
            plaintext: 'PING HOST',
            fallbackCipher: '01010000 01001001 01001110 01000111 00100000 01001000 01001111 01010011 01010100',
            hints: [
              'There are 9 bytes: 2 words (4 and 4 letters) separated by 00100000 (ASCII 32 = SPACE).',
              'First byte: 01010000 = 64 + 16 = 80 = P. Second byte: 01001001 = 64 + 8 + 1 = 73 = I.',
              'The first word is PING — a classic network check command followed by a 4-letter target starting with H.'
            ]
          },
          {
            id: 'b08',
            plaintext: 'LOCK GATE',
            fallbackCipher: '01001100 01001111 01000011 01001011 00100000 01000111 01000001 01010100 01000101',
            hints: [
              'There are 9 bytes: 2 words (4 and 4 letters) separated by 00100000 (ASCII 32 = SPACE).',
              'First byte: 01001100 = 64 + 8 + 4 = 76 = L. Second byte: 01001111 = 64 + 8 + 4 + 2 + 1 = 79 = O.',
              'The first word is LOCK, and the second 4-letter word is an entry barrier starting with G.'
            ]
          },
          {
            id: 'b09',
            plaintext: 'SET NEW KEY',
            fallbackCipher: '01010011 01000101 01010100 00100000 01001110 01000101 01010111 00100000 01001011 01000101 01011001',
            hints: [
              'There are 11 bytes: 3 words (3, 3, and 3 letters) separated by 00100000 (ASCII 32 = SPACE).',
              'First byte: 01010011 = 64 + 16 + 2 + 1 = 83 = S. Notice 01000101 = 69 = E appears in all 3 words!',
              'The first word is SET — it instructs you to configure a fresh encryption key.'
            ]
          },
          {
            id: 'b10',
            plaintext: 'HIDE MY IP',
            fallbackCipher: '01001000 01001001 01000100 01000101 00100000 01001101 01011001 00100000 01001001 01010000',
            hints: [
              'There are 10 bytes: 3 words (4, 2, and 2 letters) separated by 00100000 (ASCII 32 = SPACE).',
              'First byte: 01001000 = 64 + 8 = 72 = H. Second byte: 01001001 = 64 + 8 + 1 = 73 = I.',
              'The first word is HIDE — a privacy phrase ending with the 2-letter network address abbreviation.'
            ]
          },
          {
            id: 'b11',
            plaintext: 'SCAN NODE',
            fallbackCipher: '01010011 01000011 01000001 01001110 00100000 01001110 01001111 01000100 01000101',
            hints: [
              'There are 9 bytes: 2 words (4 and 4 letters) separated by 00100000 (ASCII 32 = SPACE).',
              'First byte: 01010011 = 64 + 16 + 2 + 1 = 83 = S. Second byte: 01000011 = 64 + 2 + 1 = 67 = C.',
              'The first word is SCAN, and the second 4-letter word is a device on a network starting with N.'
            ]
          },
          {
            id: 'b12',
            plaintext: 'LOG IN NOW',
            fallbackCipher: '01001100 01001111 01000111 00100000 01001001 01001110 00100000 01001110 01001111 01010111',
            hints: [
              'There are 10 bytes: 3 words (3, 2, and 3 letters) separated by 00100000 (ASCII 32 = SPACE).',
              'First byte: 01001100 = 64 + 8 + 4 = 76 = L. Second byte: 01001111 = 64 + 8 + 4 + 2 + 1 = 79 = O.',
              'The first two words are LOG IN, followed by a 3-letter word meaning immediately.'
            ]
          }
        ]
      },
      '3': {
        level: 3,
        name: 'Hard',
        method: 'Morse Code',
        questions: [
          {
            id: 'm01',
            plaintext: 'CRYPTO HUNT',
            fallbackCipher: '-.-. .-. -.-- .--. - --- / .... ..- -. -',
            hints: [
              'The message has 2 words separated by a slash ( / ): 6 letters and 4 letters.',
              'Match each pattern in the Morse alphabet: -.-. = C, .-. = R at the start, and - = T at the end.',
              'The first word is CRYPTO — the full phrase is the title of this game!'
            ]
          },
          {
            id: 'm02',
            plaintext: 'SECRET CODE',
            fallbackCipher: '... . -.-. .-. . - / -.-. --- -.. .',
            hints: [
              'The message has 2 words separated by a slash ( / ): 6 letters and 4 letters.',
              'The first letter is ... = S, the second is . = E, and the last letter is . = E.',
              'The first word is SECRET, and the second 4-letter word is a hidden cipher (starts with C).'
            ]
          },
          {
            id: 'm03',
            plaintext: 'DARK NETWORK',
            fallbackCipher: '-.. .- .-. -.- / -. . - .-- --- .-. -.-',
            hints: [
              'The message has 2 words separated by a slash ( / ): 4 letters and 7 letters.',
              'The message begins with -.. = D and .- = A, and both words end with -.- = K.',
              'The first word is DARK, and the second 7-letter word means interconnected computers.'
            ]
          },
          {
            id: 'm04',
            plaintext: 'SAVE THE KEY',
            fallbackCipher: '... .- ...- . / - .... . / -.- . -.--',
            hints: [
              'The message has 3 words separated by slashes ( / ): 4, 3, and 3 letters.',
              'First letter is ... = S, middle word - .... . = THE, and last letter is -.-- = Y.',
              'The first two words are SAVE THE, followed by the 3-letter item used to decrypt messages.'
            ]
          },
          {
            id: 'm05',
            plaintext: 'HOLD THE LINE',
            fallbackCipher: '.... --- .-.. -.. / - .... . / .-.. .. -. .',
            hints: [
              'The message has 3 words separated by slashes ( / ): 4, 3, and 4 letters.',
              'First letter is .... = H, second is --- = O, and the middle word - .... . decodes to THE.',
              'The first two words are HOLD THE — a defensive command ending with a 4-letter word starting with L.'
            ]
          },
          {
            id: 'm06',
            plaintext: 'ZERO DAY BUG',
            fallbackCipher: '--.. . .-. --- / -.. .- -.-- / -... ..- --.',
            hints: [
              'The message has 3 words separated by slashes ( / ): 4, 3, and 3 letters.',
              'First letter is --.. = Z, second is . = E, and the very last letter is --. = G.',
              'The first word is ZERO — a famous cybersecurity term for an unpatched software flaw.'
            ]
          },
          {
            id: 'm07',
            plaintext: 'ROOT ACCESS',
            fallbackCipher: '.-. --- --- - / .- -.-. -.-. . ... ...',
            hints: [
              'The message has 2 words separated by a slash ( / ): 4 letters and 6 letters.',
              'First word starts with .-. = R followed by two --- = O. Last two patterns are both ... = S.',
              'The first word is ROOT, referring to administrator-level system entry.'
            ]
          },
          {
            id: 'm08',
            plaintext: 'DATA BREACH',
            fallbackCipher: '-.. .- - .- / -... .-. . .- -.-. ....',
            hints: [
              'The message has 2 words separated by a slash ( / ): 4 letters and 6 letters.',
              'Starts with -.. = D and .- = A; the second word begins with -... = B and ends with .... = H.',
              'The first word is DATA — together this phrase describes an unauthorized security leak.'
            ]
          },
          {
            id: 'm09',
            plaintext: 'TRUST NO ONE',
            fallbackCipher: '- .-. ..- ... - / -. --- / --- -. .',
            hints: [
              'The message has 3 words separated by slashes ( / ): 5, 2, and 3 letters.',
              'First word starts and ends with - = T. Middle word is -. = N and --- = O.',
              'The first two words are TRUST NO — a classic zero-trust security motto.'
            ]
          },
          {
            id: 'm10',
            plaintext: 'STAY SAFE NOW',
            fallbackCipher: '... - .- -.-- / ... .- ..-. . / -. --- .--',
            hints: [
              'The message has 3 words separated by slashes ( / ): 4, 4, and 3 letters.',
              'Both the first and second words start with ... = S. The message ends with .-- = W.',
              'The first word is STAY, followed by a 4-letter word meaning secure and a 3-letter time word.'
            ]
          },
          {
            id: 'm11',
            plaintext: 'CYBER SHIELD',
            fallbackCipher: '-.-. -.-- -... . .-. / ... .... .. . .-.. -..',
            hints: [
              'The message has 2 words separated by a slash ( / ): 5 letters and 6 letters.',
              'First letter is -.-. = C, second is -.-- = Y. The last letter is -.. = D.',
              'The first word is CYBER, and the second word is a protective barrier starting with S.'
            ]
          },
          {
            id: 'm12',
            plaintext: 'FIREWALL ON',
            fallbackCipher: '..-. .. .-. . .-- .- .-.. .-.. / --- -.',
            hints: [
              'The message has 2 words separated by a slash ( / ): 8 letters and 2 letters.',
              'First letter is ..-. = F, second is .. = I. The short second word is --- = O and -. = N.',
              'The first word is FIREWALL, indicating that network traffic protection is active.'
            ]
          }
        ]
      }
    }
  };

  var loadedBank = DEFAULT_BANK;

  /* -------------------------------------------------------------------
     RIWAYAT SOAL (agar saat main lagi tidak mendapat soal yang sama)
     ------------------------------------------------------------------- */
  function readHistory(storageKey) {
    try {
      var raw = root.localStorage && root.localStorage.getItem(storageKey || DEFAULT_STORAGE_KEY);
      var parsed = raw ? JSON.parse(raw) : null;
      return (parsed && typeof parsed === 'object') ? parsed : {};
    } catch (e) {
      return {};
    }
  }

  function writeHistory(history, storageKey) {
    try {
      if (root.localStorage) {
        root.localStorage.setItem(storageKey || DEFAULT_STORAGE_KEY, JSON.stringify(history));
      }
    } catch (e) {
      /* abaikan bila storage penuh / dibatasi */
    }
  }

  function randomInt(max) {
    if (root.crypto && root.crypto.getRandomValues && max > 0) {
      var buf = new Uint32Array(1);
      root.crypto.getRandomValues(buf);
      return buf[0] % max;
    }
    return Math.floor(Math.random() * max);
  }

  /**
   * Memilih 1 soal acak untuk satu level dari dictionary, menghindari
   * soal yang sudah muncul di sesi-sesi sebelumnya.
   */
  function pickQuestionForLevel(levelKey, bank, storageKey) {
    var source = bank || loadedBank || DEFAULT_BANK;
    var key = String(levelKey);
    var group = source.levels && source.levels[key];
    var pool = (group && Array.isArray(group.questions)) ? group.questions : [];
    if (pool.length === 0) return null;

    var history = readHistory(storageKey);
    var usedIds = Array.isArray(history[key]) ? history[key].slice() : [];
    var lastId = usedIds.length > 0 ? usedIds[usedIds.length - 1] : null;

    var candidates = pool.filter(function (q) {
      return usedIds.indexOf(q.id) === -1;
    });

    // Kalau semua soal di level ini sudah pernah dipakai, reset siklus
    // tapi tetap hindari soal yang baru saja muncul terakhir kali.
    if (candidates.length === 0) {
      usedIds = [];
      candidates = pool.filter(function (q) { return q.id !== lastId; });
      if (candidates.length === 0) candidates = pool.slice();
    }

    var chosen = candidates[randomInt(candidates.length)];
    usedIds.push(chosen.id);
    history[key] = usedIds;
    writeHistory(history, storageKey);

    return chosen;
  }

  /**
   * Memilih tepat 1 soal acak untuk setiap level (1, 2, 3) untuk 1 sesi main.
   */
  function pickSessionQuestions(bank, storageKey) {
    var source = bank || loadedBank || DEFAULT_BANK;
    var levelKeys = Object.keys(source.levels || {}).sort(function (a, b) {
      return Number(a) - Number(b);
    });
    var selected = {};
    levelKeys.forEach(function (key) {
      selected[key] = pickQuestionForLevel(key, source, storageKey);
    });
    return selected;
  }

  /**
   * Memuat questions.json bila berjalan lewat HTTP/HTTPS; bila dibuka
   * langsung via file:// atau gagal fetch, memakai DEFAULT_BANK.
   */
  function load(jsonPath) {
    var path = jsonPath || 'questions.json';
    var isHttp = root.location && (root.location.protocol === 'http:' || root.location.protocol === 'https:');

    if (!isHttp || typeof root.fetch !== 'function') {
      loadedBank = DEFAULT_BANK;
      return Promise.resolve(loadedBank);
    }

    return root.fetch(path, { cache: 'no-store' })
      .then(function (res) {
        if (!res.ok) throw new Error('HTTP ' + res.status);
        return res.json();
      })
      .then(function (data) {
        if (data && data.levels && Object.keys(data.levels).length > 0) {
          loadedBank = data;
          return loadedBank;
        }
        loadedBank = DEFAULT_BANK;
        return loadedBank;
      })
      .catch(function (err) {
        console.warn('[questions] Menggunakan dictionary bawaan (questions.json tidak dimuat):', err && err.message);
        loadedBank = DEFAULT_BANK;
        return loadedBank;
      });
  }

  function getTotalQuestionCount(bank) {
    var source = bank || loadedBank || DEFAULT_BANK;
    if (!source.levels) return 0;
    return Object.keys(source.levels).reduce(function (sum, key) {
      var qs = source.levels[key] && source.levels[key].questions;
      return sum + (Array.isArray(qs) ? qs.length : 0);
    }, 0);
  }

  /* -------------------------------------------------------------------
     EXPORT
     ------------------------------------------------------------------- */
  root.QUESTION_BANK = DEFAULT_BANK;
  root.QuestionBank = {
    load: load,
    getBank: function () { return loadedBank; },
    pickQuestionForLevel: pickQuestionForLevel,
    pickSessionQuestions: pickSessionQuestions,
    getTotalQuestionCount: getTotalQuestionCount
  };
})(typeof window !== 'undefined' ? window : globalThis);
