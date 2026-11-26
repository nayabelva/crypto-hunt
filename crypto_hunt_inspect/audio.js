/* =====================================================================
   CRYPTO HUNT: The Secret Code Challenge
   audio.js  -  8-TRACK BACKGROUND MUSIC, SFX & CROSS-PAGE CONTINUITY

   Fitur utama:
     1. 8 trek musik latar 100% offline (Web Audio API) dengan genre beragam:
          01. CYBER FOCUS      (Ambient Cyberpunk · 96 BPM)
          02. NEON PULSE       (Synthwave Beat · 112 BPM)
          03. LO-FI TERMINAL   (Chill Lo-Fi Rhodes · 78 BPM)
          04. 8-BIT ARCADE     (Retro Chiptune · 128 BPM)
          05. STEALTH OPS      (Spy Tension · 88 BPM)
          06. SYNTHWAVE NIGHT  (Retro 80s Outrun · 104 BPM)
          07. DEEP SPACE       (Sci-Fi Ambient · 72 BPM)
          08. MATRIX OVERDRIVE (Cyber Techno · 132 BPM)
     2. Auto-play langsung saat halaman dibuka (mengikuti izin browser;
        jika browser menahan autoplay tab baru, otomatis menyala pada
        sentuhan/klik/ketikan pertama).
     3. Musik tetap berjalan TANPA PUTUS saat berpindah halaman
        (Home <-> Game <-> Result) melalui Persistent Audio Host di
        index.html + sinkronisasi postMessage & posisi beat.
     4. Efek suara (SFX): correct, wrong, hint, penalty, complete.
   ===================================================================== */

(function (root) {
  'use strict';

  var STORAGE_KEY = 'cryptoHuntAudio';
  var CURSOR_KEY  = 'cryptoHuntAudioCursor';
  var AudioCtx    = root.AudioContext || root.webkitAudioContext;
  var IS_EMBEDDED = (function () {
    try { return root.self !== root.top; } catch (e) { return true; }
  })();

  /* -------------------------------------------------------------------
     1. DAFTAR 8 TREK MUSIK (beragam genre, tempo, chord, & instrumen)
     ------------------------------------------------------------------- */
  function midiToFreq(midi) {
    return 440 * Math.pow(2, (midi - 69) / 12);
  }

  var TRACKS = [
    {
      id: 'cyber-focus',
      name: '01 · CYBER FOCUS',
      shortName: 'CYBER FOCUS',
      bpm: 96,
      padWave: 'triangle',
      arpWave: 'triangle',
      bassWave: 'triangle',
      chords: [
        [57, 60, 64, 67, 71], // Am9
        [53, 57, 60, 64, 69], // Fmaj7
        [48, 55, 60, 64, 67], // Cmaj7
        [52, 55, 59, 62, 67]  // Em7
      ],
      bass: [45, 41, 36, 40],
      bassStyle: 'ambient',
      arpPattern: [0, -1, 2, -1, 3, -1, 4, 2, 1, -1, 3, -1, 2, -1, 4, -1],
      arpOctave: 12,
      kickSteps: [],
      snareSteps: [],
      hatSteps: [2, 6, 10, 14],
      hatLevel: 0.022,
      padLevel: 0.075,
      arpLevel: 0.085,
      padCutoff: 800,
      arpCutoff: 1900,
      delayMix: 0.30
    },
    {
      id: 'neon-pulse',
      name: '02 · NEON PULSE',
      shortName: 'NEON PULSE',
      bpm: 112,
      padWave: 'triangle',
      arpWave: 'sawtooth',
      bassWave: 'sawtooth',
      chords: [
        [50, 53, 57, 62, 65], // Dm
        [46, 50, 53, 58, 62], // Bb
        [53, 57, 60, 65, 69], // F
        [48, 52, 55, 60, 64]  // C
      ],
      bass: [38, 34, 41, 36],
      bassStyle: 'octave',
      arpPattern: [0, 2, 3, 2, 4, 3, 2, 1, 0, 3, 4, 2, 3, 2, 4, 3],
      arpOctave: 12,
      kickSteps: [0, 4, 8, 12],
      snareSteps: [4, 12],
      hatSteps: [2, 6, 10, 14],
      hatLevel: 0.036,
      padLevel: 0.065,
      arpLevel: 0.07,
      padCutoff: 950,
      arpCutoff: 2300,
      delayMix: 0.28
    },
    {
      id: 'lofi-terminal',
      name: '03 · LO-FI TERMINAL',
      shortName: 'LO-FI TERMINAL',
      bpm: 78,
      padWave: 'sine',
      arpWave: 'sine',
      bassWave: 'sine',
      chords: [
        [53, 57, 60, 64, 67], // Fmaj9
        [52, 55, 59, 62, 67], // Em7
        [50, 53, 57, 60, 64], // Dm9
        [48, 52, 55, 59, 64]  // Cmaj7
      ],
      bass: [41, 40, 38, 36],
      bassStyle: 'lofi',
      arpPattern: [2, -1, -1, 4, -1, 3, -1, -1, 1, -1, 3, -1, 4, -1, 2, -1],
      arpOctave: 12,
      kickSteps: [0, 6, 10],
      snareSteps: [4, 12],
      hatSteps: [0, 2, 4, 6, 8, 10, 12, 14],
      hatLevel: 0.018,
      padLevel: 0.09,
      arpLevel: 0.095,
      padCutoff: 650,
      arpCutoff: 1300,
      delayMix: 0.24
    },
    {
      id: '8bit-arcade',
      name: '04 · 8-BIT ARCADE',
      shortName: '8-BIT ARCADE',
      bpm: 128,
      padWave: 'square',
      arpWave: 'square',
      bassWave: 'triangle',
      chords: [
        [52, 55, 59, 64, 67], // Em
        [48, 52, 55, 60, 64], // C
        [55, 59, 62, 67, 71], // G
        [50, 54, 57, 62, 66]  // D
      ],
      bass: [40, 36, 43, 38],
      bassStyle: 'bounce',
      arpPattern: [0, 2, 4, 2, 3, 2, 4, -1, 1, 2, 4, 3, 2, 4, 3, 2],
      arpOctave: 12,
      kickSteps: [0, 4, 8, 12],
      snareSteps: [4, 12],
      hatSteps: [2, 6, 10, 14],
      hatLevel: 0.032,
      padLevel: 0.032,
      arpLevel: 0.052,
      padCutoff: 1100,
      arpCutoff: 2800,
      delayMix: 0.16
    },
    {
      id: 'stealth-ops',
      name: '05 · STEALTH OPS',
      shortName: 'STEALTH OPS',
      bpm: 88,
      padWave: 'triangle',
      arpWave: 'triangle',
      bassWave: 'sawtooth',
      chords: [
        [54, 57, 61, 64, 69], // F#m7
        [50, 54, 57, 61, 66], // Dmaj7
        [47, 50, 54, 57, 62], // Bm7
        [49, 53, 56, 59, 64]  // C#7
      ],
      bass: [42, 38, 35, 37],
      bassStyle: 'spy',
      arpPattern: [0, -1, -1, 2, -1, -1, 3, -1, 0, -1, 4, -1, -1, 2, -1, 1],
      arpOctave: 12,
      kickSteps: [0, 10],
      snareSteps: [],
      hatSteps: [0, 3, 4, 8, 11, 12, 14],
      hatLevel: 0.026,
      padLevel: 0.072,
      arpLevel: 0.082,
      padCutoff: 620,
      arpCutoff: 1650,
      delayMix: 0.34
    },
    {
      id: 'synthwave-night',
      name: '06 · SYNTHWAVE NIGHT',
      shortName: 'SYNTHWAVE NIGHT',
      bpm: 104,
      padWave: 'sawtooth',
      arpWave: 'sawtooth',
      bassWave: 'sawtooth',
      chords: [
        [48, 51, 55, 60, 63], // Cm
        [44, 48, 51, 56, 60], // Ab
        [51, 55, 58, 63, 67], // Eb
        [46, 50, 53, 58, 62]  // Bb
      ],
      bass: [36, 32, 39, 34],
      bassStyle: 'driving',
      arpPattern: [0, -1, 2, 3, 4, -1, 3, 2, 0, 2, 3, -1, 4, 3, 2, -1],
      arpOctave: 12,
      kickSteps: [0, 4, 8, 12],
      snareSteps: [4, 12],
      hatSteps: [2, 6, 10, 14],
      hatLevel: 0.03,
      padLevel: 0.048,
      arpLevel: 0.064,
      padCutoff: 1150,
      arpCutoff: 2400,
      delayMix: 0.34
    },
    {
      id: 'deep-space',
      name: '07 · DEEP SPACE',
      shortName: 'DEEP SPACE',
      bpm: 72,
      padWave: 'sine',
      arpWave: 'sine',
      bassWave: 'sine',
      chords: [
        [55, 58, 62, 65, 69], // Gm9
        [51, 55, 58, 62, 67], // Ebmaj7
        [46, 53, 58, 62, 65], // Bbmaj7
        [53, 57, 60, 65, 67]  // Fadd9
      ],
      bass: [43, 39, 34, 41],
      bassStyle: 'drone',
      arpPattern: [4, -1, -1, -1, 2, -1, 3, -1, -1, -1, 4, -1, 1, -1, -1, -1],
      arpOctave: 24,
      kickSteps: [],
      snareSteps: [],
      hatSteps: [],
      hatLevel: 0,
      padLevel: 0.095,
      arpLevel: 0.075,
      padCutoff: 600,
      arpCutoff: 2200,
      delayMix: 0.44
    },
    {
      id: 'matrix-overdrive',
      name: '08 · MATRIX OVERDRIVE',
      shortName: 'MATRIX OVERDRIVE',
      bpm: 132,
      padWave: 'sawtooth',
      arpWave: 'sawtooth',
      bassWave: 'sawtooth',
      chords: [
        [55, 58, 62, 67, 70], // Gm
        [53, 57, 60, 65, 69], // F
        [51, 55, 58, 63, 67], // Eb
        [50, 54, 57, 62, 66]  // D
      ],
      bass: [43, 41, 39, 38],
      bassStyle: 'acid',
      arpPattern: [0, 3, 2, 4, 0, 2, 3, 4, 1, 3, 2, 4, 3, 2, 4, 1],
      arpOctave: 12,
      kickSteps: [0, 4, 8, 12],
      snareSteps: [4, 12],
      hatSteps: [0, 2, 4, 6, 8, 10, 12, 14],
      hatLevel: 0.038,
      padLevel: 0.04,
      arpLevel: 0.056,
      padCutoff: 980,
      arpCutoff: 2900,
      delayMix: 0.26
    }
  ];

  /* -------------------------------------------------------------------
     2. PREFERENSI & KURSOR BEAT (localStorage)
     ------------------------------------------------------------------- */
  function loadPrefs() {
    var fallback = { enabled: true, track: 0, volume: 0.45 };
    try {
      var raw = root.localStorage && root.localStorage.getItem(STORAGE_KEY);
      if (!raw) return fallback;
      var parsed = JSON.parse(raw);
      return {
        enabled: typeof parsed.enabled === 'boolean' ? parsed.enabled : fallback.enabled,
        track: (typeof parsed.track === 'number' && TRACKS[parsed.track]) ? parsed.track : 0,
        volume: typeof parsed.volume === 'number' ? Math.min(1, Math.max(0, parsed.volume)) : fallback.volume
      };
    } catch (e) {
      return fallback;
    }
  }

  function savePrefs() {
    try {
      if (root.localStorage) {
        root.localStorage.setItem(STORAGE_KEY, JSON.stringify({
          enabled: prefs.enabled,
          track: prefs.track,
          volume: prefs.volume
        }));
      }
    } catch (e) { /* abaikan */ }
  }

  function saveCursor(step) {
    try {
      if (root.localStorage) {
        root.localStorage.setItem(CURSOR_KEY, JSON.stringify({
          step: step,
          track: prefs.track,
          at: Date.now()
        }));
      }
    } catch (e) { /* abaikan */ }
  }

  function restoreCursor() {
    try {
      var raw = root.localStorage && root.localStorage.getItem(CURSOR_KEY);
      if (!raw) return 0;
      var parsed = JSON.parse(raw);
      if (!parsed || parsed.track !== prefs.track) return 0;
      var elapsedMs = Date.now() - (Number(parsed.at) || 0);
      if (elapsedMs < 0 || elapsedMs > 30000) return 0;
      var track = TRACKS[prefs.track] || TRACKS[0];
      var stepMs = (60 / track.bpm / 4) * 1000;
      var advanced = Math.floor(elapsedMs / stepMs);
      return ((Number(parsed.step) || 0) + advanced) % 64;
    } catch (e) {
      return 0;
    }
  }

  /* -------------------------------------------------------------------
     3. STATE ENGINE & EMBEDDED CLIENT BRIDGE
     ------------------------------------------------------------------- */
  var prefs = loadPrefs();
  var ctx = null;
  var masterGain = null;
  var musicGain = null;
  var sfxGain = null;
  var delayNode = null;
  var delayFeedback = null;
  var noiseBuffer = null;

  var isPlaying = false;
  var isWaitingGesture = false;
  var schedulerId = null;
  var currentStep = restoreCursor();
  var nextNoteTime = 0;
  var listeners = [];
  var remoteState = null; // khusus saat halaman berjalan di dalam iframe host

  function getState() {
    if (IS_EMBEDDED && remoteState) return remoteState;
    var track = TRACKS[prefs.track] || TRACKS[0];
    return {
      supported: !!AudioCtx,
      embedded: IS_EMBEDDED,
      enabled: prefs.enabled,
      playing: isPlaying,
      waitingGesture: isWaitingGesture,
      trackIndex: prefs.track,
      trackName: track.shortName,
      trackFullName: track.name,
      trackCount: TRACKS.length,
      volume: prefs.volume
    };
  }

  function broadcastStateToFrame() {
    if (IS_EMBEDDED) return;
    var frame = document.getElementById('appFrame');
    if (frame && frame.contentWindow) {
      try {
        frame.contentWindow.postMessage({
          type: 'CRYPTO_AUDIO_STATE',
          state: getState()
        }, '*');
      } catch (e) { /* abaikan */ }
    }
  }

  function notify() {
    var snapshot = getState();
    listeners.forEach(function (fn) {
      try { fn(snapshot); } catch (e) { /* abaikan */ }
    });
    broadcastStateToFrame();
  }

  function sendToHost(action, payload) {
    try {
      root.parent.postMessage({
        type: 'CRYPTO_AUDIO_CMD',
        action: action,
        payload: payload
      }, '*');
    } catch (e) { /* abaikan */ }
  }

  /* -------------------------------------------------------------------
     4. WEB AUDIO GRAPH & SINTESIS 8 TREK
     ------------------------------------------------------------------- */
  function ensureContext() {
    if (IS_EMBEDDED || !AudioCtx) return null;
    if (ctx) return ctx;

    ctx = new AudioCtx();

    var comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -16;
    comp.knee.value = 18;
    comp.ratio.value = 4;

    masterGain = ctx.createGain();
    masterGain.gain.value = prefs.volume;

    musicGain = ctx.createGain();
    musicGain.gain.value = 0.0001;

    sfxGain = ctx.createGain();
    sfxGain.gain.value = 0.65;

    delayNode = ctx.createDelay(1.0);
    delayNode.delayTime.value = 0.375;

    delayFeedback = ctx.createGain();
    delayFeedback.gain.value = 0.28;

    var delayFilter = ctx.createBiquadFilter();
    delayFilter.type = 'lowpass';
    delayFilter.frequency.value = 1750;

    delayNode.connect(delayFilter);
    delayFilter.connect(delayFeedback);
    delayFeedback.connect(delayNode);
    delayFilter.connect(musicGain);

    musicGain.connect(comp);
    sfxGain.connect(comp);
    comp.connect(masterGain);
    masterGain.connect(ctx.destination);

    // Buffer noise untuk hi-hat & snare
    var sampleCount = Math.floor(ctx.sampleRate * 0.15);
    noiseBuffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
    var channel = noiseBuffer.getChannelData(0);
    for (var i = 0; i < sampleCount; i++) {
      channel[i] = Math.random() * 2 - 1;
    }

    return ctx;
  }

  function syncDelayForTrack(track) {
    if (!ctx || !delayNode || !delayFeedback) return;
    delayNode.delayTime.setTargetAtTime((60 / track.bpm) * 0.75, ctx.currentTime, 0.05);
    delayFeedback.gain.setTargetAtTime(track.delayMix || 0.28, ctx.currentTime, 0.05);
  }

  function playPadChord(track, midiNotes, time, duration) {
    var filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(track.padCutoff * 0.72, time);
    filter.frequency.linearRampToValueAtTime(track.padCutoff, time + duration * 0.45);
    filter.frequency.linearRampToValueAtTime(track.padCutoff * 0.65, time + duration);

    var env = ctx.createGain();
    var peak = track.padLevel || 0.07;
    env.gain.setValueAtTime(0.0001, time);
    env.gain.linearRampToValueAtTime(peak, time + Math.min(0.45, duration * 0.25));
    env.gain.setValueAtTime(peak * 0.85, time + Math.max(0.05, duration - 0.35));
    env.gain.exponentialRampToValueAtTime(0.0001, time + duration);

    filter.connect(env);
    env.connect(musicGain);

    midiNotes.slice(0, 3).forEach(function (note, idx) {
      var osc = ctx.createOscillator();
      osc.type = idx === 0 ? track.padWave : (track.padWave === 'square' ? 'triangle' : 'sine');
      osc.frequency.setValueAtTime(midiToFreq(note), time);
      osc.detune.setValueAtTime((idx - 1) * 4, time);
      osc.connect(filter);
      osc.start(time);
      osc.stop(time + duration + 0.05);
    });
  }

  function playBassNote(track, midi, time, duration, bright) {
    var osc = ctx.createOscillator();
    osc.type = track.bassWave || 'triangle';
    osc.frequency.setValueAtTime(midiToFreq(midi), time);

    var filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.Q.value = track.bassStyle === 'acid' ? 5.5 : 1.0;
    filter.frequency.setValueAtTime(bright ? 520 : 300, time);
    filter.frequency.exponentialRampToValueAtTime(135, time + duration);

    var env = ctx.createGain();
    var gain = track.bassWave === 'sawtooth' ? 0.125 : 0.16;
    env.gain.setValueAtTime(0.0001, time);
    env.gain.linearRampToValueAtTime(gain, time + 0.015);
    env.gain.exponentialRampToValueAtTime(0.0001, time + duration);

    osc.connect(filter);
    filter.connect(env);
    env.connect(musicGain);

    osc.start(time);
    osc.stop(time + duration + 0.04);
  }

  function playArpNote(track, midi, time, duration) {
    var osc = ctx.createOscillator();
    osc.type = track.arpWave || 'triangle';
    osc.frequency.setValueAtTime(midiToFreq(midi), time);

    var filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(track.arpCutoff, time);
    filter.frequency.exponentialRampToValueAtTime(480, time + duration);

    var env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, time);
    env.gain.linearRampToValueAtTime(track.arpLevel || 0.08, time + 0.01);
    env.gain.exponentialRampToValueAtTime(0.0001, time + duration);

    osc.connect(filter);
    filter.connect(env);
    env.connect(musicGain);
    if (delayNode) env.connect(delayNode);

    osc.start(time);
    osc.stop(time + duration + 0.04);
  }

  function playKick(time) {
    var osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(130, time);
    osc.frequency.exponentialRampToValueAtTime(40, time + 0.12);

    var env = ctx.createGain();
    env.gain.setValueAtTime(0.18, time);
    env.gain.exponentialRampToValueAtTime(0.0001, time + 0.16);

    osc.connect(env);
    env.connect(musicGain);
    osc.start(time);
    osc.stop(time + 0.18);
  }

  function playSnare(time) {
    if (!noiseBuffer) return;
    var src = ctx.createBufferSource();
    src.buffer = noiseBuffer;

    var bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1850, time);
    bp.Q.value = 0.9;

    var env = ctx.createGain();
    env.gain.setValueAtTime(0.065, time);
    env.gain.exponentialRampToValueAtTime(0.0001, time + 0.11);

    src.connect(bp);
    bp.connect(env);
    env.connect(musicGain);
    src.start(time);
    src.stop(time + 0.12);
  }

  function playHat(time, level) {
    if (!noiseBuffer || level <= 0) return;
    var src = ctx.createBufferSource();
    src.buffer = noiseBuffer;

    var hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(7500, time);

    var env = ctx.createGain();
    env.gain.setValueAtTime(level, time);
    env.gain.exponentialRampToValueAtTime(0.0001, time + 0.04);

    src.connect(hp);
    hp.connect(env);
    env.connect(musicGain);
    src.start(time);
    src.stop(time + 0.05);
  }

  function scheduleBass(track, bassMidi, stepInBar, time, stepDur) {
    var style = track.bassStyle;
    if (style === 'octave') {
      if (stepInBar % 2 === 0) {
        playBassNote(track, bassMidi + (stepInBar % 4 === 2 ? 12 : 0), time, stepDur * 1.8, true);
      }
    } else if (style === 'driving') {
      if (stepInBar % 2 === 0) {
        playBassNote(track, bassMidi, time, stepDur * 1.7, stepInBar % 4 === 0);
      }
    } else if (style === 'bounce') {
      if (stepInBar % 4 === 0) playBassNote(track, bassMidi, time, stepDur * 1.8, false);
      else if (stepInBar % 4 === 2) playBassNote(track, bassMidi + 7, time, stepDur * 1.5, true);
    } else if (style === 'spy') {
      if (stepInBar === 0 || stepInBar === 6 || stepInBar === 10) {
        playBassNote(track, bassMidi, time, stepDur * 2.4, true);
      } else if (stepInBar === 14) {
        playBassNote(track, bassMidi + 3, time, stepDur * 1.8, true);
      }
    } else if (style === 'acid') {
      var acidOff = [0, 0, 12, 0, 7, 0, 10, 0, 0, 12, 0, 7, 0, 3, 5, 7][stepInBar];
      playBassNote(track, bassMidi + acidOff, time, stepDur * 0.9, stepInBar % 2 === 0);
    } else if (style === 'lofi') {
      if (stepInBar === 0 || stepInBar === 10) {
        playBassNote(track, bassMidi, time, stepDur * 5.2, false);
      }
    } else if (style === 'drone') {
      if (stepInBar === 0) {
        playBassNote(track, bassMidi, time, stepDur * 15.5, false);
      }
    } else {
      // ambient default
      if (stepInBar === 0 || stepInBar === 8 || stepInBar === 12) {
        playBassNote(track, bassMidi, time, stepDur * 4, false);
      }
    }
  }

  function scheduleStep(stepIndex, time) {
    var track = TRACKS[prefs.track] || TRACKS[0];
    var stepDur = 60 / track.bpm / 4;
    var barIndex = Math.floor(stepIndex / 16) % track.chords.length;
    var stepInBar = stepIndex % 16;
    var chord = track.chords[barIndex];
    var bassMidi = track.bass[barIndex];

    if (stepInBar === 0) {
      playPadChord(track, chord, time, stepDur * 16);
    }

    scheduleBass(track, bassMidi, stepInBar, time, stepDur);

    var arpIdx = track.arpPattern[stepInBar];
    if (arpIdx >= 0 && chord[arpIdx] !== undefined) {
      playArpNote(track, chord[arpIdx] + (track.arpOctave || 12), time, stepDur * 2.0);
    }

    if (track.kickSteps.indexOf(stepInBar) !== -1) playKick(time);
    if (track.snareSteps.indexOf(stepInBar) !== -1) playSnare(time);
    if (track.hatSteps.indexOf(stepInBar) !== -1) playHat(time, track.hatLevel);
  }

  function runScheduler() {
    if (!isPlaying || !ctx || ctx.state !== 'running') return;

    var track = TRACKS[prefs.track] || TRACKS[0];
    var stepDur = 60 / track.bpm / 4;

    if (nextNoteTime < ctx.currentTime - 0.4) {
      nextNoteTime = ctx.currentTime + 0.05;
    }

    while (nextNoteTime < ctx.currentTime + 0.16) {
      scheduleStep(currentStep, nextNoteTime);
      nextNoteTime += stepDur;
      currentStep = (currentStep + 1) % 64;
      if (currentStep % 4 === 0) saveCursor(currentStep);
    }
  }

  /* -------------------------------------------------------------------
     5. KONTROL PEMUTARAN (Play, Pause, Switch Track, Volume)
     ------------------------------------------------------------------- */
  function startPlaybackLoop(fastFade) {
    if (!ctx) return;
    if (schedulerId) clearInterval(schedulerId);

    isPlaying = true;
    isWaitingGesture = false;
    nextNoteTime = ctx.currentTime + 0.04;

    var track = TRACKS[prefs.track] || TRACKS[0];
    syncDelayForTrack(track);

    musicGain.gain.cancelScheduledValues(ctx.currentTime);
    musicGain.gain.setTargetAtTime(0.85, ctx.currentTime, fastFade ? 0.08 : 0.22);

    schedulerId = setInterval(runScheduler, 50);
    runScheduler();
    notify();
  }

  function play(fastFade) {
    if (IS_EMBEDDED) { sendToHost('play'); return; }

    prefs.enabled = true;
    savePrefs();

    var audio = ensureContext();
    if (!audio) { notify(); return; }

    if (audio.state === 'running') {
      startPlaybackLoop(fastFade);
      return;
    }

    isWaitingGesture = true;
    notify();

    audio.resume().then(function () {
      if (prefs.enabled && audio.state === 'running') {
        startPlaybackLoop(fastFade);
      }
    }).catch(function () {
      isWaitingGesture = true;
      notify();
    });
  }

  function pause() {
    if (IS_EMBEDDED) { sendToHost('pause'); return; }

    prefs.enabled = false;
    isPlaying = false;
    isWaitingGesture = false;
    savePrefs();

    if (schedulerId) {
      clearInterval(schedulerId);
      schedulerId = null;
    }

    if (ctx && musicGain) {
      musicGain.gain.cancelScheduledValues(ctx.currentTime);
      musicGain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.08);
    }

    notify();
  }

  function toggle() {
    if (IS_EMBEDDED) { sendToHost('toggle'); return; }
    if (isPlaying) pause();
    else play(false);
  }

  function setTrack(index) {
    if (IS_EMBEDDED) { sendToHost('setTrack', Number(index)); return; }

    var idx = ((Number(index) || 0) % TRACKS.length + TRACKS.length) % TRACKS.length;
    prefs.track = idx;
    currentStep = 0;
    savePrefs();
    saveCursor(0);

    if (isPlaying && ctx) {
      syncDelayForTrack(TRACKS[idx]);
      nextNoteTime = ctx.currentTime + 0.05;
      notify();
    } else if (prefs.enabled) {
      play(true);
    } else {
      notify();
    }
  }

  function nextTrack() {
    if (IS_EMBEDDED) { sendToHost('nextTrack'); return; }
    setTrack(prefs.track + 1);
  }

  function prevTrack() {
    if (IS_EMBEDDED) { sendToHost('prevTrack'); return; }
    setTrack(prefs.track - 1);
  }

  function setVolume(vol) {
    var clamped = Math.min(1, Math.max(0, Number(vol)));
    if (isNaN(clamped)) return;
    if (IS_EMBEDDED) { sendToHost('setVolume', clamped); return; }

    prefs.volume = clamped;
    savePrefs();
    if (ctx && masterGain) {
      masterGain.gain.setTargetAtTime(clamped, ctx.currentTime, 0.03);
    }
    notify();
  }

  /* -------------------------------------------------------------------
     6. EFEK SUARA (SFX)
     ------------------------------------------------------------------- */
  function playTone(freq, startOffset, duration, type, gainLevel) {
    var t = ctx.currentTime + startOffset;
    var osc = ctx.createOscillator();
    osc.type = type || 'triangle';
    osc.frequency.setValueAtTime(freq, t);

    var env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, t);
    env.gain.linearRampToValueAtTime(gainLevel || 0.18, t + 0.01);
    env.gain.exponentialRampToValueAtTime(0.0001, t + duration);

    osc.connect(env);
    env.connect(sfxGain);
    osc.start(t);
    osc.stop(t + duration + 0.03);
  }

  function playSfx(name) {
    if (IS_EMBEDDED) { sendToHost('playSfx', name); return; }
    if (!prefs.enabled || prefs.volume <= 0.01) return;
    var audio = ensureContext();
    if (!audio || audio.state !== 'running') return;

    if (name === 'correct') {
      playTone(523.25, 0.00, 0.14, 'triangle', 0.22);
      playTone(659.25, 0.08, 0.14, 'triangle', 0.22);
      playTone(783.99, 0.16, 0.16, 'triangle', 0.24);
      playTone(1046.5, 0.24, 0.34, 'sine',     0.24);
    } else if (name === 'wrong') {
      playTone(196.0,  0.00, 0.14, 'sawtooth', 0.11);
      playTone(155.56, 0.11, 0.22, 'sawtooth', 0.11);
    } else if (name === 'hint') {
      playTone(659.25, 0.00, 0.12, 'sine', 0.16);
      playTone(987.77, 0.09, 0.24, 'sine', 0.18);
    } else if (name === 'penalty') {
      playTone(440.0,  0.00, 0.14, 'triangle', 0.18);
      playTone(349.23, 0.16, 0.22, 'triangle', 0.18);
    } else if (name === 'complete') {
      playTone(523.25, 0.00, 0.15, 'triangle', 0.20);
      playTone(659.25, 0.10, 0.15, 'triangle', 0.20);
      playTone(783.99, 0.20, 0.15, 'triangle', 0.22);
      playTone(987.77, 0.30, 0.18, 'triangle', 0.22);
      playTone(1046.5, 0.42, 0.45, 'sine',     0.25);
    }
  }

  /* -------------------------------------------------------------------
     7. AUTO-PLAY LANGSUNG + FALLBACK GESTURE UNLOCK
     ------------------------------------------------------------------- */
  function setupAutoPlay() {
    if (IS_EMBEDDED) {
      // Di dalam iframe host: cukup pancing audio parent saat ada interaksi pertama
      function unlockParentOnGesture(e) {
        if (e && e.target && e.target.closest && e.target.closest('#musicToggle')) return;
        if (remoteState && remoteState.waitingGesture && !remoteState.playing) {
          sendToHost('play');
        }
      }
      document.addEventListener('pointerdown', unlockParentOnGesture, true);
      document.addEventListener('keydown', unlockParentOnGesture, true);
      sendToHost('getState');
      return;
    }

    if (!AudioCtx) return;

    // 1) Langsung coba putar otomatis saat halaman dibuka
    if (prefs.enabled) {
      play(true);
    }

    // 2) Jika kebijakan browser menahan autoplay sebelum interaksi pertama,
    //    langsung nyalakan otomatis pada klik / sentuhan / tombol pertama
    function unlockOnGesture(e) {
      if (e && e.target && e.target.closest && e.target.closest('#musicToggle')) {
        return;
      }
      if (prefs.enabled && !isPlaying) {
        play(true);
      }
      if (isPlaying) {
        document.removeEventListener('pointerdown', unlockOnGesture, true);
        document.removeEventListener('mousedown', unlockOnGesture, true);
        document.removeEventListener('touchstart', unlockOnGesture, true);
        document.removeEventListener('keydown', unlockOnGesture, true);
      }
    }

    document.addEventListener('pointerdown', unlockOnGesture, true);
    document.addEventListener('mousedown', unlockOnGesture, true);
    document.addEventListener('touchstart', unlockOnGesture, true);
    document.addEventListener('keydown', unlockOnGesture, true);

    root.addEventListener('beforeunload', function () {
      if (isPlaying) saveCursor(currentStep);
    });
  }

  /* -------------------------------------------------------------------
     8. PERSISTENT CROSS-PAGE NAVIGATION (musik tidak pernah terputus!)
     - Di index.html (Host): klik link ke game.html / result.html dibuka
       dalam iframe layar penuh (#appFrame) sehingga AudioContext di
       index.html terus berjalan tanpa jeda.
     - Di game.html / result.html (Embedded): link kembali ke index.html
       mengirim pesan CRYPTO_NAV_HOME agar kembali ke beranda mulus.
     ------------------------------------------------------------------- */
  function setupCrossPageBridge() {
    if (IS_EMBEDDED) {
      // Terima pembaruan status musik dari parent host
      root.addEventListener('message', function (e) {
        var msg = e && e.data;
        if (msg && msg.type === 'CRYPTO_AUDIO_STATE' && msg.state) {
          remoteState = msg.state;
          notify();
        }
      });

      // Sinkronkan judul tab ke parent host
      try {
        root.parent.postMessage({ type: 'CRYPTO_SET_TITLE', title: document.title }, '*');
      } catch (e) { /* abaikan */ }

      // Intercept tombol/link kembali ke index.html agar musik tetap berjalan
      document.addEventListener('click', function (e) {
        if (e.defaultPrevented || e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
        var anchor = e.target && e.target.closest && e.target.closest('a[href]');
        if (!anchor) return;
        var href = anchor.getAttribute('href');
        if (href === 'index.html' || href === './index.html') {
          e.preventDefault();
          try {
            root.parent.postMessage({ type: 'CRYPTO_NAV_HOME' }, '*');
          } catch (err) {
            root.location.href = href;
          }
        }
      });
      return;
    }

    // Host mode (khusus index.html yang memiliki #appFrame)
    var appFrame = document.getElementById('appFrame');
    if (!appFrame) return;

    var homeTitle = document.title;

    function openInFrame(pageUrl) {
      if (prefs.enabled && !isPlaying) play(true);
      appFrame.src = pageUrl;
      appFrame.hidden = false;
      document.body.classList.add('app-frame-open');
      if (root.location.hash !== '#play') {
        try { root.location.hash = 'play'; } catch (e) { /* abaikan */ }
      }
    }

    function closeFrame() {
      if (appFrame.hidden) return;
      appFrame.hidden = true;
      appFrame.src = 'about:blank';
      document.body.classList.remove('app-frame-open');
      document.title = homeTitle;
      if (root.location.hash === '#play') {
        try { root.location.hash = 'home'; } catch (e) { /* abaikan */ }
      }
    }

    appFrame.addEventListener('load', function () {
      if (!appFrame.hidden) {
        broadcastStateToFrame();
        try { appFrame.contentWindow.focus(); } catch (e) { /* abaikan */ }
      }
    });

    // Tangkap klik "Play Now" / "START GAME" di index.html
    document.addEventListener('click', function (e) {
      if (e.defaultPrevented || e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
      var anchor = e.target && e.target.closest && e.target.closest('a[href]');
      if (!anchor) return;
      var href = anchor.getAttribute('href');
      if (href === 'game.html' || href === './game.html' || href === 'result.html' || href === './result.html') {
        e.preventDefault();
        openInFrame(href);
      }
    });

    // Dukung tombol Back browser untuk keluar dari frame ke Home
    root.addEventListener('hashchange', function () {
      if (root.location.hash !== '#play' && !appFrame.hidden) {
        closeFrame();
      }
    });

    // Terima perintah audio & navigasi dari game.html / result.html di dalam iframe
    root.addEventListener('message', function (e) {
      var msg = e && e.data;
      if (!msg || typeof msg !== 'object') return;

      if (msg.type === 'CRYPTO_NAV_HOME') {
        closeFrame();
      } else if (msg.type === 'CRYPTO_SET_TITLE' && msg.title && !appFrame.hidden) {
        document.title = msg.title;
      } else if (msg.type === 'CRYPTO_AUDIO_CMD') {
        if (msg.action === 'play') play(true);
        else if (msg.action === 'pause') pause();
        else if (msg.action === 'toggle') toggle();
        else if (msg.action === 'nextTrack') nextTrack();
        else if (msg.action === 'prevTrack') prevTrack();
        else if (msg.action === 'setTrack') setTrack(msg.payload);
        else if (msg.action === 'setVolume') setVolume(msg.payload);
        else if (msg.action === 'playSfx') playSfx(msg.payload);
        else if (msg.action === 'getState') broadcastStateToFrame();
      }
    });

    // Jika halaman dibuka dengan #play langsung
    if (root.location.hash === '#play') {
      openInFrame('game.html');
    }
  }

  /* -------------------------------------------------------------------
     9. BINDING OTOMATIS KE WIDGET MUSIK NAVBAR (#musicControl)
     ------------------------------------------------------------------- */
  function bindNavbarControls() {
    var toggleBtn = document.getElementById('musicToggle');
    var prevBtn   = document.getElementById('musicPrevBtn');
    var nextBtn   = document.getElementById('musicTrackBtn');
    var selectEl  = document.getElementById('musicSelect');
    var volInput  = document.getElementById('musicVolume');
    var labelEl   = document.getElementById('musicLabel');

    if (!toggleBtn) return;

    // Isi daftar 8 trek ke dropdown <select> bila tersedia
    if (selectEl && selectEl.options.length === 0) {
      TRACKS.forEach(function (t, idx) {
        var opt = document.createElement('option');
        opt.value = String(idx);
        opt.textContent = t.name;
        selectEl.appendChild(opt);
      });
    }

    function syncUI(st) {
      toggleBtn.classList.toggle('is-playing', !!st.playing);
      toggleBtn.classList.toggle('is-waiting', !!(st.waitingGesture && !st.playing));
      toggleBtn.setAttribute('aria-pressed', String(!!st.playing));
      toggleBtn.title = st.playing
        ? 'Pause music (' + st.trackName + ')'
        : (st.waitingGesture ? 'Click to enable music (' + st.trackName + ')' : 'Play music (' + st.trackName + ')');

      if (labelEl) {
        if (st.playing) labelEl.textContent = 'ON';
        else if (st.waitingGesture) labelEl.textContent = 'TAP';
        else labelEl.textContent = 'OFF';
      }

      if (selectEl && document.activeElement !== selectEl) {
        selectEl.value = String(st.trackIndex || 0);
      }

      if (volInput && document.activeElement !== volInput) {
        volInput.value = Math.round((st.volume !== undefined ? st.volume : 0.45) * 100);
      }
    }

    toggleBtn.addEventListener('click', function () { toggle(); });
    if (prevBtn) prevBtn.addEventListener('click', function () { prevTrack(); });
    if (nextBtn) nextBtn.addEventListener('click', function () { nextTrack(); });
    if (selectEl) {
      selectEl.addEventListener('change', function () {
        setTrack(Number(selectEl.value));
      });
    }
    if (volInput) {
      volInput.addEventListener('input', function () {
        setVolume(Number(volInput.value) / 100);
      });
    }

    onStateChange(syncUI);
    syncUI(getState());
  }

  function onStateChange(fn) {
    if (typeof fn === 'function') listeners.push(fn);
  }

  function init() {
    setupCrossPageBridge();
    bindNavbarControls();
    setupAutoPlay();
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', init);
    } else {
      init();
    }
  }

  /* -------------------------------------------------------------------
     EXPORT
     ------------------------------------------------------------------- */
  root.CryptoAudio = {
    play: play,
    pause: pause,
    toggle: toggle,
    setTrack: setTrack,
    nextTrack: nextTrack,
    prevTrack: prevTrack,
    setVolume: setVolume,
    playSfx: playSfx,
    getState: getState,
    onStateChange: onStateChange,
    TRACKS: TRACKS.map(function (t) { return { id: t.id, name: t.name, shortName: t.shortName, bpm: t.bpm }; })
  };
})(typeof window !== 'undefined' ? window : globalThis);
