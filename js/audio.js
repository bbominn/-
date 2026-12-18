/**
 * AI CAFE – 레시피 대모험
 * 완전 오프라인 Web Audio API 8-bit 레트로 칩튠 배경음악 및 효과음 엔진
 */
(function (global) {
  'use strict';

  const AICafe = (global.AICafe = global.AICafe || {});

  let ctx = null;
  let bgmEnabled = true;
  let sfxEnabled = true;
  let bgmTimer = null;
  let bgmStep = 0;
  let isBgmPlaying = false;

  // 주파수 테이블 (Hz)
  const NOTE = {
    R: 0,
    C3: 130.81, D3: 146.83, E3: 164.81, F3: 174.61, G3: 196.00, A3: 220.00, B3: 246.94,
    C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, G4: 392.00, A4: 440.00, B4: 493.88,
    C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46, G5: 783.99, A5: 880.00, B5: 987.77,
    C6: 1046.50,
  };

  // 경쾌한 레트로 카페 RPG 어드벤처 멜로디 (64스텝 루프, 16분/8분음표 감성)
  const MELODY = [
    'E5','R','G5','E5', 'C5','R','D5','E5',
    'F5','R','A5','G5', 'E5','R','R','R',
    'D5','R','F5','E5', 'D5','R','B4','D5',
    'C5','E5','G5','R', 'E5','R','R','R',

    'A5','R','G5','F5', 'E5','R','G5','C5',
    'D5','R','F5','A5', 'G5','R','E5','R',
    'F5','E5','D5','C5', 'D5','R','G5','F5',
    'E5','R','C5','R', 'C5','R','R','R',
  ];

  // 따뜻한 트라이앵글 베이스라인
  const BASS = [
    'C3','R','G3','R', 'C3','R','G3','R',
    'F3','R','C4','R', 'C3','R','G3','R',
    'G3','R','D4','R', 'G3','R','B3','R',
    'C3','R','G3','R', 'C3','G3','E3','G3',

    'F3','R','C4','R', 'C3','R','G3','R',
    'D3','R','A3','R', 'G3','R','D4','R',
    'F3','R','A3','R', 'G3','R','B3','R',
    'C3','R','G3','R', 'C3','R','G3','R',
  ];

  function ensureContext() {
    if (!ctx) {
      const AudioCtx = global.AudioContext || global.webkitAudioContext;
      if (!AudioCtx) return null;
      ctx = new AudioCtx();
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function playTone(freq, duration, type, volume, startDelay, slideToFreq) {
    const audioCtx = ensureContext();
    if (!audioCtx || !freq || freq <= 0) return;

    const now = audioCtx.currentTime + (startDelay || 0);
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();

    osc.type = type || 'square';
    osc.frequency.setValueAtTime(freq, now);
    if (slideToFreq) {
      osc.frequency.exponentialRampToValueAtTime(slideToFreq, now + duration);
    }

    const vol = Math.max(0.0001, volume || 0.08);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(vol, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  function init() {
    const saved = AICafe.Data.loadAudioSettings();
    bgmEnabled = saved.bgm;
    sfxEnabled = saved.sfx;
  }

  function startBgm() {
    if (!bgmEnabled) return;
    ensureContext();
    if (isBgmPlaying) return;
    isBgmPlaying = true;

    const stepMs = 175;
    bgmTimer = global.setInterval(() => {
      if (!bgmEnabled || !isBgmPlaying) return;
      if (!ctx || ctx.state !== 'running') return;

      const mNote = NOTE[MELODY[bgmStep % MELODY.length]];
      const bNote = NOTE[BASS[bgmStep % BASS.length]];

      if (mNote) {
        playTone(mNote, 0.145, 'square', 0.032, 0);
      }
      if (bNote) {
        playTone(bNote, 0.16, 'triangle', 0.055, 0);
      }
      bgmStep = (bgmStep + 1) % MELODY.length;
    }, stepMs);
  }

  function stopBgm() {
    isBgmPlaying = false;
    if (bgmTimer) {
      global.clearInterval(bgmTimer);
      bgmTimer = null;
    }
  }

  function setBgmEnabled(val) {
    bgmEnabled = !!val;
    AICafe.Data.saveAudioSettings({ bgm: bgmEnabled, sfx: sfxEnabled });
    if (bgmEnabled) {
      startBgm();
    } else {
      stopBgm();
    }
  }

  function setSfxEnabled(val) {
    sfxEnabled = !!val;
    AICafe.Data.saveAudioSettings({ bgm: bgmEnabled, sfx: sfxEnabled });
  }

  function isBgmOn() {
    return bgmEnabled;
  }

  function isSfxOn() {
    return sfxEnabled;
  }

  // ==================== 효과음 모음 ====================

  function playClick() {
    if (!sfxEnabled) return;
    playTone(620, 0.05, 'square', 0.06, 0, 760);
  }

  function playStep() {
    if (!sfxEnabled) return;
    playTone(185 + Math.random() * 25, 0.035, 'triangle', 0.028, 0, 110);
  }

  function playPickup(category) {
    if (!sfxEnabled) return;
    if (category === 'base') {
      // 시원하게 따르는 느낌 + 차임
      playTone(392, 0.08, 'triangle', 0.09, 0, 523.25);
      playTone(523.25, 0.09, 'square', 0.06, 0.06);
      playTone(659.25, 0.11, 'square', 0.06, 0.13);
      playTone(783.99, 0.16, 'square', 0.07, 0.2);
    } else if (category === 'flavor') {
      playTone(440, 0.07, 'square', 0.06, 0);
      playTone(587.33, 0.08, 'square', 0.065, 0.06);
      playTone(880, 0.16, 'square', 0.07, 0.13);
    } else if (category === 'ice') {
      // 얼음 딸랑 소리
      playTone(1046.5, 0.06, 'sine', 0.08, 0);
      playTone(1318.5, 0.09, 'sine', 0.07, 0.05);
      playTone(1567.9, 0.12, 'triangle', 0.06, 0.1);
    } else {
      // 토핑 반짝 획득음
      playTone(523.25, 0.06, 'square', 0.06, 0);
      playTone(659.25, 0.07, 'square', 0.065, 0.055);
      playTone(783.99, 0.08, 'square', 0.065, 0.11);
      playTone(1046.5, 0.14, 'square', 0.07, 0.165);
    }
  }

  function playBlocked() {
    if (!sfxEnabled) return;
    playTone(190, 0.09, 'sawtooth', 0.055, 0, 150);
    playTone(145, 0.12, 'sawtooth', 0.055, 0.1, 115);
  }

  function playCafeUnlocked() {
    if (!sfxEnabled) return;
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    notes.forEach((n, idx) => {
      playTone(n, 0.14, 'square', 0.065, idx * 0.075);
      playTone(n * 0.5, 0.14, 'triangle', 0.05, idx * 0.075);
    });
  }

  function playCountdownTick(urgent) {
    if (!sfxEnabled) return;
    playTone(urgent ? 940 : 760, 0.06, 'square', 0.05, 0);
  }

  function playVictory() {
    if (!sfxEnabled) return;
    const seq = [
      { f: 523.25, t: 0.0, d: 0.11 },
      { f: 659.25, t: 0.11, d: 0.11 },
      { f: 783.99, t: 0.22, d: 0.11 },
      { f: 1046.5, t: 0.34, d: 0.22 },
      { f: 783.99, t: 0.56, d: 0.1 },
      { f: 1046.5, t: 0.68, d: 0.42 },
    ];
    seq.forEach((n) => {
      playTone(n.f, n.d, 'square', 0.075, n.t);
      playTone(n.f * 0.5, n.d, 'triangle', 0.06, n.t);
    });
  }

  function playFail() {
    if (!sfxEnabled) return;
    const seq = [
      { f: 392.0, t: 0.0, d: 0.18 },
      { f: 349.23, t: 0.19, d: 0.18 },
      { f: 329.63, t: 0.38, d: 0.18 },
      { f: 261.63, t: 0.58, d: 0.42 },
    ];
    seq.forEach((n) => {
      playTone(n.f, n.d, 'triangle', 0.08, n.t);
      playTone(n.f * 0.5, n.d, 'square', 0.035, n.t);
    });
  }

  function playHitHazard() {
    if (!sfxEnabled) return;
    playTone(260, 0.08, 'sawtooth', 0.08, 0, 120);
    playTone(170, 0.14, 'square', 0.07, 0.07, 90);
  }

  function playSlowSquelch() {
    if (!sfxEnabled) return;
    playTone(140, 0.07, 'triangle', 0.05, 0, 95);
  }

  function playBoost() {
    if (!sfxEnabled) return;
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    notes.forEach((f, i) => {
      playTone(f, 0.08, 'square', 0.065, i * 0.045);
    });
  }

  function playShieldBlock() {
    if (!sfxEnabled) return;
    playTone(880, 0.07, 'triangle', 0.08, 0, 1174.6);
    playTone(1174.6, 0.11, 'sine', 0.07, 0.06);
  }

  function playWarp() {
    if (!sfxEnabled) return;
    playTone(320, 0.18, 'sine', 0.08, 0, 1280);
    playTone(640, 0.2, 'triangle', 0.06, 0.06, 260);
    playTone(980, 0.14, 'square', 0.045, 0.14, 1480);
  }

  AICafe.Audio = {
    init,
    ensureContext,
    startBgm,
    stopBgm,
    setBgmEnabled,
    setSfxEnabled,
    isBgmOn,
    isSfxOn,
    playClick,
    playStep,
    playPickup,
    playBlocked,
    playCafeUnlocked,
    playCountdownTick,
    playVictory,
    playFail,
    playHitHazard,
    playSlowSquelch,
    playBoost,
    playShieldBlock,
    playWarp,
  };
})(window);
