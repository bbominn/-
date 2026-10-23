/**
 * 🍓 슈의 과일 던지기 대작전 (Fruit Throwing Game) 🍇
 * 2000s Retro Korean Flash Game Engine
 */

(function () {
  'use strict';

  /* ========================================================
     1. 데이터 정의 (과일, 캐릭터, 장소)
     ======================================================== */
  const FRUITS = [
    {
      id: 'strawberry',
      name: '딸기',
      emoji: '🍓',
      color: '#ff2d55',
      splatColor: 'rgba(255, 45, 85, 0.9)',
      desc: '새콤달콤 빨간 즙이 팡팡 터져요!'
    },
    {
      id: 'apple',
      name: '사과',
      emoji: '🍎',
      color: '#e02424',
      splatColor: 'rgba(224, 36, 36, 0.9)',
      desc: '아삭아삭 묵직한 빨간 사과!'
    },
    {
      id: 'banana',
      name: '바나나',
      emoji: '🍌',
      color: '#ffd000',
      splatColor: 'rgba(255, 214, 10, 0.9)',
      desc: '달콤쫀득 부드러운 노란 과즙!'
    },
    {
      id: 'watermelon',
      name: '수박',
      emoji: '🍉',
      color: '#ff3366',
      splatColor: 'rgba(255, 51, 102, 0.95)',
      desc: '시원하고 강력한 대왕 수박 과즙!'
    },
    {
      id: 'peach',
      name: '복숭아',
      emoji: '🍑',
      color: '#ff8da1',
      splatColor: 'rgba(255, 141, 161, 0.9)',
      desc: '향긋하고 말랑말랑한 핑크빛 즙!'
    },
    {
      id: 'grape',
      name: '포도',
      emoji: '🍇',
      color: '#9b51e0',
      splatColor: 'rgba(155, 81, 224, 0.9)',
      desc: '탱글탱글 진한 보랏빛 포도즙!'
    },
    {
      id: 'orange',
      name: '감귤',
      emoji: '🍊',
      color: '#ff922b',
      splatColor: 'rgba(255, 146, 43, 0.9)',
      desc: '상큼톡톡 튀는 주황빛 비타민 즙!'
    },
    {
      id: 'lemon',
      name: '레몬',
      emoji: '🍋',
      color: '#ffd43b',
      splatColor: 'rgba(255, 212, 59, 0.9)',
      desc: '아이셔! 찌릿찌릿 상큼한 레몬즙!'
    }
  ];

  const CHARACTERS = [
    {
      id: 'sue',
      name: '새침데기 슈',
      role: '양갈래 핑크 리본 소녀',
      themeColor: '#ff4d88',
      svgIdle: `
        <svg viewBox="0 0 160 200" width="100%" height="100%">
          <circle cx="28" cy="65" r="26" fill="#ff7da7" />
          <circle cx="132" cy="65" r="26" fill="#ff7da7" />
          <polygon points="30,55 10,75 35,90" fill="#ff7da7" />
          <polygon points="130,55 150,75 125,90" fill="#ff7da7" />
          <path d="M 30,55 C 20,40 10,50 25,60 C 10,70 20,80 30,65 Z" fill="#ff1493" />
          <path d="M 130,55 C 140,40 150,50 135,60 C 150,70 140,80 130,65 Z" fill="#ff1493" />
          <circle cx="30" cy="58" r="5" fill="#ffe600" />
          <circle cx="130" cy="58" r="5" fill="#ffe600" />
          <path d="M 52,110 L 108,110 L 126,175 L 34,175 Z" fill="#ff99bb" />
          <polygon points="45,175 115,175 120,182 40,182" fill="#ffffff" />
          <rect x="74" y="100" width="12" height="15" fill="#ffe0bd" />
          <ellipse cx="44" cy="128" rx="8" ry="18" fill="#ffe0bd" transform="rotate(20 44 128)" />
          <ellipse cx="116" cy="128" rx="8" ry="18" fill="#ffe0bd" transform="rotate(-20 116 128)" />
          <ellipse cx="80" cy="72" rx="36" ry="38" fill="#ffe0bd" />
          <ellipse cx="58" cy="85" rx="8" ry="5" fill="#ff9cb4" opacity="0.75" />
          <ellipse cx="102" cy="85" rx="8" ry="5" fill="#ff9cb4" opacity="0.75" />
          <ellipse cx="64" cy="72" rx="7" ry="10" fill="#3a1d28" />
          <circle cx="62" cy="69" r="3.5" fill="#ffffff" />
          <circle cx="66" cy="75" r="1.5" fill="#ffffff" />
          <ellipse cx="96" cy="72" rx="7" ry="10" fill="#3a1d28" />
          <circle cx="94" cy="69" r="3.5" fill="#ffffff" />
          <circle cx="98" cy="75" r="1.5" fill="#ffffff" />
          <path d="M 57,63 Q 64,59 71,63" stroke="#3a1d28" stroke-width="2.5" fill="none" />
          <path d="M 89,63 Q 96,59 103,63" stroke="#3a1d28" stroke-width="2.5" fill="none" />
          <circle cx="80" cy="79" r="1.5" fill="#e59882" />
          <path d="M 74,86 Q 80,92 86,86" stroke="#d84873" stroke-width="2.5" fill="none" stroke-linecap="round" />
          <path d="M 46,62 C 55,42 105,42 114,62 C 104,50 90,56 80,52 C 70,56 56,50 46,62 Z" fill="#ff7da7" />
        </svg>
      `,
      svgHit: `
        <svg viewBox="0 0 160 200" width="100%" height="100%">
          <circle cx="25" cy="60" r="26" fill="#ff7da7" />
          <circle cx="135" cy="60" r="26" fill="#ff7da7" />
          <path d="M 28,52 C 18,37 8,47 23,57 Z" fill="#ff1493" />
          <path d="M 132,52 C 142,37 152,47 137,57 Z" fill="#ff1493" />
          <path d="M 52,110 L 108,110 L 126,175 L 34,175 Z" fill="#ff99bb" />
          <ellipse cx="80" cy="72" rx="36" ry="38" fill="#ffe0bd" />
          <ellipse cx="58" cy="85" rx="10" ry="7" fill="#ff6b8b" opacity="0.85" />
          <ellipse cx="102" cy="85" rx="10" ry="7" fill="#ff6b8b" opacity="0.85" />
          <path d="M 58,68 L 70,74 L 58,80" stroke="#3a1d28" stroke-width="3.5" fill="none" stroke-linecap="round" />
          <path d="M 102,68 L 90,74 L 102,80" stroke="#3a1d28" stroke-width="3.5" fill="none" stroke-linecap="round" />
          <ellipse cx="80" cy="90" rx="8" ry="11" fill="#990033" />
          <circle cx="80" cy="94" r="4" fill="#ff6699" />
          <ellipse cx="118" cy="60" rx="4" ry="7" fill="#70d6ff" transform="rotate(25 118 60)" />
          <path d="M 46,62 C 55,42 105,42 114,62 C 104,50 90,56 80,52 C 70,56 56,50 46,62 Z" fill="#ff7da7" />
        </svg>
      `
    },
    {
      id: 'minnie',
      name: '장난꾸러기 민이',
      role: '반창고 붙인 개구쟁이',
      themeColor: '#ff922b',
      svgIdle: `
        <svg viewBox="0 0 160 200" width="100%" height="100%">
          <polygon points="45,45 60,20 75,40 90,18 105,42 120,30 115,65 45,65" fill="#8d5b4c" />
          <path d="M 48,115 L 112,115 L 122,175 L 38,175 Z" fill="#ffb84d" />
          <rect x="74" y="102" width="12" height="15" fill="#fed8b1" />
          <ellipse cx="80" cy="74" rx="35" ry="36" fill="#fed8b1" />
          <ellipse cx="58" cy="85" rx="7" ry="5" fill="#ffaa7f" opacity="0.7" />
          <ellipse cx="102" cy="85" rx="7" ry="5" fill="#ffaa7f" opacity="0.7" />
          <rect x="92" y="80" width="16" height="8" rx="2" fill="#ffd19a" stroke="#d49b6a" stroke-width="1.5" transform="rotate(15 92 80)" />
          <path d="M 58,72 Q 65,65 72,72" stroke="#331e17" stroke-width="3" fill="none" stroke-linecap="round" />
          <ellipse cx="96" cy="72" rx="6" ry="8" fill="#331e17" />
          <circle cx="94" cy="70" r="2.5" fill="#fff" />
          <path d="M 72,88 Q 82,98 90,86" stroke="#c04e28" stroke-width="2.8" fill="none" stroke-linecap="round" />
        </svg>
      `,
      svgHit: `
        <svg viewBox="0 0 160 200" width="100%" height="100%">
          <polygon points="40,48 55,15 75,38 92,12 110,40 125,25 118,68 40,68" fill="#8d5b4c" />
          <path d="M 48,115 L 112,115 L 122,175 L 38,175 Z" fill="#ffb84d" />
          <ellipse cx="80" cy="74" rx="35" ry="36" fill="#fed8b1" />
          <path d="M 60,72 A 6 6 0 1 0 70 72 A 4 4 0 1 0 64 72" stroke="#331e17" stroke-width="2.5" fill="none" />
          <path d="M 90,72 A 6 6 0 1 0 100 72 A 4 4 0 1 0 94 72" stroke="#331e17" stroke-width="2.5" fill="none" />
          <ellipse cx="80" cy="92" rx="9" ry="12" fill="#8a2000" />
          <circle cx="115" cy="55" r="5" fill="#70d6ff" />
        </svg>
      `
    },
    {
      id: 'luna',
      name: '도도한 루나',
      role: '보랏빛 단발의 멋쟁이',
      themeColor: '#9b51e0',
      svgIdle: `
        <svg viewBox="0 0 160 200" width="100%" height="100%">
          <path d="M 42,60 C 40,110 48,135 56,135 C 50,100 48,65 52,50 Z" fill="#6d429a" />
          <path d="M 118,60 C 120,110 112,135 104,135 C 110,100 112,65 108,50 Z" fill="#6d429a" />
          <ellipse cx="80" cy="62" rx="42" ry="35" fill="#7e52b0" />
          <path d="M 52,112 L 108,112 L 122,175 L 38,175 Z" fill="#b388eb" />
          <ellipse cx="80" cy="74" rx="34" ry="36" fill="#ffe3d8" />
          <ellipse cx="58" cy="86" rx="6" ry="4" fill="#ff99bb" opacity="0.6" />
          <ellipse cx="102" cy="86" rx="6" ry="4" fill="#ff99bb" opacity="0.6" />
          <ellipse cx="64" cy="73" rx="7" ry="8" fill="#3a1b5c" />
          <circle cx="62" cy="70" r="2.5" fill="#fff" />
          <ellipse cx="96" cy="73" rx="7" ry="8" fill="#3a1b5c" />
          <circle cx="94" cy="70" r="2.5" fill="#fff" />
          <path d="M 56,66 L 72,68" stroke="#3a1b5c" stroke-width="2.5" />
          <path d="M 104,66 L 88,68" stroke="#3a1b5c" stroke-width="2.5" />
          <path d="M 76,87 Q 84,89 88,85" stroke="#7e326b" stroke-width="2.5" fill="none" stroke-linecap="round" />
        </svg>
      `,
      svgHit: `
        <svg viewBox="0 0 160 200" width="100%" height="100%">
          <ellipse cx="80" cy="62" rx="42" ry="35" fill="#7e52b0" />
          <path d="M 52,112 L 108,112 L 122,175 L 38,175 Z" fill="#b388eb" />
          <ellipse cx="80" cy="74" rx="34" ry="36" fill="#ffe3d8" />
          <path d="M 58,74 L 70,70" stroke="#3a1b5c" stroke-width="3.5" stroke-linecap="round" />
          <path d="M 102,74 L 90,70" stroke="#3a1b5c" stroke-width="3.5" stroke-linecap="round" />
          <ellipse cx="58" cy="85" rx="10" ry="7" fill="#ff528f" opacity="0.8" />
          <ellipse cx="102" cy="85" rx="10" ry="7" fill="#ff528f" opacity="0.8" />
          <path d="M 72,92 Q 80,85 88,94" stroke="#7e326b" stroke-width="3" fill="none" stroke-linecap="round" />
        </svg>
      `
    },
    {
      id: 'popo',
      name: '곰돌이 포포',
      role: '둥글둥글 귀여운 테디베어',
      themeColor: '#a0522d',
      svgIdle: `
        <svg viewBox="0 0 160 200" width="100%" height="100%">
          <circle cx="45" cy="45" r="18" fill="#b87333" />
          <circle cx="45" cy="45" r="10" fill="#e6b89c" />
          <circle cx="115" cy="45" r="18" fill="#b87333" />
          <circle cx="115" cy="45" r="10" fill="#e6b89c" />
          <ellipse cx="80" cy="145" rx="42" ry="40" fill="#c68642" />
          <ellipse cx="80" cy="148" rx="28" ry="26" fill="#f5deb3" />
          <circle cx="80" cy="80" r="40" fill="#c68642" />
          <ellipse cx="80" cy="90" rx="18" ry="14" fill="#f5deb3" />
          <ellipse cx="80" cy="84" rx="7" ry="5" fill="#4a2511" />
          <path d="M 80,89 L 80,95 M 74,95 Q 80,100 86,95" stroke="#4a2511" stroke-width="2.5" fill="none" stroke-linecap="round" />
          <circle cx="64" cy="74" r="5" fill="#2d1508" />
          <circle cx="63" cy="72" r="1.8" fill="#ffffff" />
          <circle cx="96" cy="74" r="5" fill="#2d1508" />
          <circle cx="95" cy="72" r="1.8" fill="#ffffff" />
          <circle cx="54" cy="86" r="6" fill="#ff7f7f" opacity="0.75" />
          <circle cx="106" cy="86" r="6" fill="#ff7f7f" opacity="0.75" />
        </svg>
      `,
      svgHit: `
        <svg viewBox="0 0 160 200" width="100%" height="100%">
          <circle cx="45" cy="45" r="18" fill="#b87333" />
          <circle cx="115" cy="45" r="18" fill="#b87333" />
          <ellipse cx="80" cy="145" rx="42" ry="40" fill="#c68642" />
          <circle cx="80" cy="80" r="40" fill="#c68642" />
          <ellipse cx="80" cy="90" rx="18" ry="14" fill="#f5deb3" />
          <ellipse cx="80" cy="84" rx="7" ry="5" fill="#4a2511" />
          <path d="M 60,70 L 68,78 M 68,70 L 60,78" stroke="#2d1508" stroke-width="3" stroke-linecap="round" />
          <path d="M 92,70 L 100,78 M 100,70 L 92,78" stroke="#2d1508" stroke-width="3" stroke-linecap="round" />
          <circle cx="80" cy="96" r="6" fill="#8b0000" />
          <ellipse cx="115" cy="65" rx="5" ry="8" fill="#70d6ff" />
        </svg>
      `
    }
  ];

  const STAGES = [
    {
      id: 'classroom',
      className: 'stage-classroom',
      name: '🏫 핑크빛 교실',
      desc: '칠판과 책상이 있는 정겨운 추억의 교실!',
      previewIcon: '🏫'
    },
    {
      id: 'bakery',
      className: 'stage-bakery',
      name: '🍰 슈의 디저트 카페',
      desc: '달콤한 케이크 향기가 가득한 카페!',
      previewIcon: '🍰'
    },
    {
      id: 'beach',
      className: 'stage-beach',
      name: '🏖️ 무지개 해변',
      desc: '푸른 파도와 황금빛 모래사장이 있는 바다!',
      previewIcon: '🏖️'
    },
    {
      id: 'party',
      className: 'stage-party',
      name: '🎪 반짝반짝 파티룸',
      desc: '풍선과 조명이 반짝이는 신나는 파티장!',
      previewIcon: '🎪'
    }
  ];

  /* ========================================================
     2. 사운드 시스템 (Web Audio API - 무외부의존성 & 안전 모드)
     ======================================================== */
  class SoundManager {
    constructor() {
      this.ctx = null;
      this.enabled = true;
    }

    init() {
      try {
        if (!this.ctx) {
          const AudioContext = window.AudioContext || window.webkitAudioContext;
          if (AudioContext) {
            this.ctx = new AudioContext();
          }
        }
        if (this.ctx && this.ctx.state === 'suspended') {
          this.ctx.resume();
        }
      } catch (err) {
        console.warn('Audio init error:', err);
      }
    }

    playClick() {
      if (!this.enabled) return;
      try {
        this.init();
        if (!this.ctx) return;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(650, this.ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(880, this.ctx.currentTime + 0.08);
        gain.gain.setValueAtTime(0.25, this.ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 0.08);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start();
        osc.stop(this.ctx.currentTime + 0.08);
      } catch (e) {}
    }

    playTension(intensity) {
      if (!this.enabled) return;
      try {
        this.init();
        if (!this.ctx) return;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'triangle';
        const freq = 180 + intensity * 260;
        osc.frequency.setValueAtTime(freq, this.ctx.currentTime);
        gain.gain.setValueAtTime(0.08, this.ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 0.06);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start();
        osc.stop(this.ctx.currentTime + 0.06);
      } catch (e) {}
    }

    playThrow() {
      if (!this.enabled) return;
      try {
        this.init();
        if (!this.ctx) return;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(350, this.ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(750, this.ctx.currentTime + 0.12);
        gain.gain.setValueAtTime(0.3, this.ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 0.15);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start();
        osc.stop(this.ctx.currentTime + 0.15);
      } catch (e) {}
    }

    playSplat() {
      if (!this.enabled) return;
      try {
        this.init();
        if (!this.ctx) return;
        const bufferSize = this.ctx.sampleRate * 0.2;
        const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
          data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (this.ctx.sampleRate * 0.04));
        }
        const noise = this.ctx.createBufferSource();
        noise.buffer = buffer;

        const filter = this.ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(1400, this.ctx.currentTime);
        filter.frequency.exponentialRampToValueAtTime(200, this.ctx.currentTime + 0.18);

        const gain = this.ctx.createGain();
        gain.gain.setValueAtTime(0.6, this.ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 0.18);

        noise.connect(filter);
        filter.connect(gain);
        gain.connect(this.ctx.destination);
        noise.start();
      } catch (e) {}
    }

    playMiss() {
      if (!this.enabled) return;
      try {
        this.init();
        if (!this.ctx) return;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(220, this.ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(90, this.ctx.currentTime + 0.2);
        gain.gain.setValueAtTime(0.2, this.ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 0.2);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start();
        osc.stop(this.ctx.currentTime + 0.2);
      } catch (e) {}
    }

    playFanfare() {
      if (!this.enabled) return;
      try {
        this.init();
        if (!this.ctx) return;
        const notes = [523.25, 659.25, 783.99, 1046.50];
        notes.forEach((freq, idx) => {
          const osc = this.ctx.createOscillator();
          const gain = this.ctx.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(freq, this.ctx.currentTime + idx * 0.1);
          gain.gain.setValueAtTime(0, this.ctx.currentTime);
          gain.gain.setValueAtTime(0.3, this.ctx.currentTime + idx * 0.1);
          gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + idx * 0.1 + 0.35);
          osc.connect(gain);
          gain.connect(this.ctx.destination);
          osc.start(this.ctx.currentTime + idx * 0.1);
          osc.stop(this.ctx.currentTime + idx * 0.1 + 0.35);
        });
      } catch (e) {}
    }
  }

  const sounds = new SoundManager();

  /* ========================================================
     3. 게임 상태 변수
     ======================================================== */
  const gameState = {
    selectedFruit: FRUITS[0],
    selectedChar: CHARACTERS[0],
    selectedStage: STAGES[0],
    thrownCount: 0,
    hitCount: 0,
    isPaused: false,
    isPlaying: false,
    activeFruits: [],
    splatters: [],
    lastTensionSoundTime: 0
  };

  /* ========================================================
     4. DOM 요소 캐싱
     ======================================================== */
  const screens = {
    fruit: document.getElementById('screen-fruit-select'),
    char: document.getElementById('screen-char-select'),
    stage: document.getElementById('screen-stage-select'),
    guide: document.getElementById('screen-guide'),
    gameplay: document.getElementById('screen-gameplay')
  };

  const stageElem = document.getElementById('game-stage');
  const hudThrown = document.getElementById('hud-thrown-count');
  const hudHit = document.getElementById('hud-hit-count');
  const comboBanner = document.getElementById('combo-banner');
  const characterAvatar = document.getElementById('character-avatar');
  const splatterLayer = document.getElementById('splatter-layer');
  const gameBackdrop = document.getElementById('game-backdrop');
  const slingshotArea = document.getElementById('slingshot-area');
  const slingshotFruit = document.getElementById('slingshot-fruit');
  const readyFruitEmoji = document.getElementById('ready-fruit-emoji');
  const rubberLeft = document.getElementById('rubber-left');
  const rubberRight = document.getElementById('rubber-right');

  const canvas = document.getElementById('game-canvas');
  const ctx = canvas.getContext('2d');

  const modalPause = document.getElementById('modal-pause');
  const modalGameover = document.getElementById('modal-gameover');

  function resizeCanvas() {
    if (stageElem && canvas) {
      canvas.width = stageElem.clientWidth || 800;
      canvas.height = stageElem.clientHeight || 580;
    }
  }
  window.addEventListener('resize', resizeCanvas);
  resizeCanvas();

  /* ========================================================
     5. 화면 전환 및 초기 카드 렌더링
     ======================================================== */
  function showScreen(screenKey) {
    Object.values(screens).forEach(scr => scr.classList.remove('active'));
    screens[screenKey].classList.add('active');
    sounds.playClick();

    if (screenKey === 'gameplay') {
      resizeCanvas();
      setTimeout(updateOriginPosition, 50);
    }
  }

  // 1) 과일 선택 렌더링
  function renderFruitList() {
    const list = document.getElementById('fruit-list');
    list.innerHTML = '';
    const btnNext = document.getElementById('btn-to-char');

    FRUITS.forEach(fruit => {
      const card = document.createElement('div');
      card.className = `select-card ${gameState.selectedFruit.id === fruit.id ? 'selected' : ''}`;
      card.innerHTML = `
        <div class="card-icon">${fruit.emoji}</div>
        <div class="card-title">${fruit.name}</div>
        <div class="card-desc">${fruit.desc}</div>
      `;
      card.addEventListener('click', () => {
        sounds.playClick();
        gameState.selectedFruit = fruit;
        document.querySelectorAll('#fruit-list .select-card').forEach(c => c.classList.remove('selected'));
        card.classList.add('selected');
        btnNext.removeAttribute('disabled');
      });
      list.appendChild(card);
    });
    btnNext.removeAttribute('disabled');
  }

  // 2) 캐릭터 선택 렌더링
  function renderCharList() {
    const list = document.getElementById('char-list');
    list.innerHTML = '';
    const btnNext = document.getElementById('btn-to-stage');

    CHARACTERS.forEach(char => {
      const card = document.createElement('div');
      card.className = `select-card ${gameState.selectedChar.id === char.id ? 'selected' : ''}`;
      card.innerHTML = `
        <div class="char-card-art">${char.svgIdle}</div>
        <div class="card-title">${char.name}</div>
        <div class="card-desc">${char.role}</div>
      `;
      card.addEventListener('click', () => {
        sounds.playClick();
        gameState.selectedChar = char;
        document.querySelectorAll('#char-list .select-card').forEach(c => c.classList.remove('selected'));
        card.classList.add('selected');
        btnNext.removeAttribute('disabled');
      });
      list.appendChild(card);
    });
    btnNext.removeAttribute('disabled');
  }

  // 3) 장소 선택 렌더링
  function renderStageList() {
    const list = document.getElementById('stage-list');
    list.innerHTML = '';
    const btnNext = document.getElementById('btn-to-guide');

    STAGES.forEach(stg => {
      const card = document.createElement('div');
      card.className = `select-card ${gameState.selectedStage.id === stg.id ? 'selected' : ''}`;
      card.innerHTML = `
        <div class="stage-preview-box ${stg.className}">${stg.previewIcon}</div>
        <div class="card-title">${stg.name}</div>
        <div class="card-desc">${stg.desc}</div>
      `;
      card.addEventListener('click', () => {
        sounds.playClick();
        gameState.selectedStage = stg;
        document.querySelectorAll('#stage-list .select-card').forEach(c => c.classList.remove('selected'));
        card.classList.add('selected');
        btnNext.removeAttribute('disabled');
      });
      list.appendChild(card);
    });
    btnNext.removeAttribute('disabled');
  }

  // 4) 가이드 요약 정보 업데이트
  function updateGuideInfo() {
    document.getElementById('guide-fruit-name').textContent = `${gameState.selectedFruit.emoji} ${gameState.selectedFruit.name}`;
    document.getElementById('guide-char-name').textContent = gameState.selectedChar.name;
    document.getElementById('guide-stage-name').textContent = gameState.selectedStage.name;
  }

  /* ========================================================
     6. 인게임 초기화 및 리셋
     ======================================================== */
  function startNewGame() {
    gameState.thrownCount = 0;
    gameState.hitCount = 0;
    gameState.isPaused = false;
    gameState.isPlaying = true;
    gameState.activeFruits = [];
    gameState.splatters = [];

    // HUD 갱신
    hudThrown.textContent = '0';
    hudHit.textContent = '0';

    // 배경 테마 적용
    gameBackdrop.className = gameState.selectedStage.className;

    // 캐릭터 적용
    characterAvatar.innerHTML = gameState.selectedChar.svgIdle;
    characterAvatar.className = 'character-idle';

    // 슬링샷 과일 이모지 적용
    readyFruitEmoji.textContent = gameState.selectedFruit.emoji;
    slingshotFruit.style.display = 'flex';
    resetSlingshotVisuals();

    // 스플래터 레이어 청소
    splatterLayer.innerHTML = '';

    // 모달 닫기
    modalPause.classList.add('hidden');
    modalGameover.classList.add('hidden');

    showScreen('gameplay');
  }

  function setCharacterFace(type) {
    if (type === 'hit') {
      characterAvatar.innerHTML = gameState.selectedChar.svgHit;
      characterAvatar.className = 'character-hit';
    } else {
      characterAvatar.innerHTML = gameState.selectedChar.svgIdle;
      characterAvatar.className = 'character-idle';
    }
  }

  /* ========================================================
     7. 과일 슬링샷 & 던지기 물리 인터랙션
     ======================================================== */
  let isDragging = false;
  let dragStartX = 0;
  let dragStartY = 0;
  let dragCurrentX = 0;
  let dragCurrentY = 0;
  let originX = 400;
  let originY = 500;

  function updateOriginPosition() {
    if (!stageElem || !slingshotFruit) return;
    const stageRect = stageElem.getBoundingClientRect();
    const fruitRect = slingshotFruit.getBoundingClientRect();
    originX = fruitRect.left - stageRect.left + fruitRect.width / 2;
    originY = fruitRect.top - stageRect.top + fruitRect.height / 2;
  }

  function resetSlingshotVisuals() {
    slingshotFruit.style.transform = `translate(-50%, 0)`;
    slingshotFruit.classList.remove('dragging');
    slingshotFruit.classList.add('slingshot-fruit-ready');
    rubberLeft.setAttribute('d', 'M 40,80 Q 100,80 100,80');
    rubberRight.setAttribute('d', 'M 160,80 Q 100,80 100,80');
  }

  // 던지기 벡터 계산: 타겟 방향(위)으로 끌거나, 아래로 당겨 쏘는 슬링샷 모두 직관적으로 지원!
  function getThrowVector(dx, dy) {
    const dist = Math.hypot(dx, dy);
    if (dist < 10) return null;
    const maxDist = 130;
    const clampedDist = Math.min(dist, maxDist);
    const power = (clampedDist / maxDist) * 16 + 10;

    let targetVx, targetVy;
    if (dy < 0) {
      // 위쪽(캐릭터 방향)으로 마우스를 끌어 던지는 경우 (Fling)
      targetVx = (dx / dist) * power;
      targetVy = (dy / dist) * power;
    } else {
      // 아래쪽으로 당겨서 쏘는 슬링샷 방식인 경우 (Slingshot)
      targetVx = (-dx / dist) * power;
      targetVy = (-dy / dist) * power;
    }
    return { vx: targetVx, vy: targetVy, power, dist: clampedDist };
  }

  function onDragStart(e) {
    if (!gameState.isPlaying || gameState.isPaused) return;
    isDragging = true;
    updateOriginPosition();
    const pos = getPointerPos(e);
    dragStartX = pos.x;
    dragStartY = pos.y;
    dragCurrentX = pos.x;
    dragCurrentY = pos.y;
    slingshotFruit.classList.add('dragging');
    slingshotFruit.classList.remove('slingshot-fruit-ready');
    sounds.playTension(0.2);
  }

  function onDragMove(e) {
    if (!isDragging) return;
    const pos = getPointerPos(e);
    dragCurrentX = pos.x;
    dragCurrentY = pos.y;

    let dx = dragCurrentX - dragStartX;
    let dy = dragCurrentY - dragStartY;

    const dist = Math.hypot(dx, dy);
    const maxDist = 130;
    if (dist > maxDist) {
      dx = (dx / dist) * maxDist;
      dy = (dy / dist) * maxDist;
    }

    // 과일 위치 실시간 추적
    slingshotFruit.style.transform = `translate(calc(-50% + ${dx}px), ${dy}px)`;

    // 고무줄 SVG 업데이트
    const rubberCenterX = 100 + dx * 0.75;
    const rubberCenterY = 80 + dy * 0.75;
    rubberLeft.setAttribute('d', `M 40,80 Q ${rubberCenterX - 10},${rubberCenterY} ${rubberCenterX},${rubberCenterY}`);
    rubberRight.setAttribute('d', `M 160,80 Q ${rubberCenterX + 10},${rubberCenterY} ${rubberCenterX},${rubberCenterY}`);

    // 당기는 팽팽한 텐션 사운드
    const now = Date.now();
    if (now - gameState.lastTensionSoundTime > 160 && dist > 20) {
      sounds.playTension(dist / maxDist);
      gameState.lastTensionSoundTime = now;
    }
  }

  function onDragEnd() {
    if (!isDragging) return;
    isDragging = false;
    slingshotFruit.classList.remove('dragging');

    let dx = dragCurrentX - dragStartX;
    let dy = dragCurrentY - dragStartY;
    const vec = getThrowVector(dx, dy);

    if (!vec || vec.dist < 18) {
      resetSlingshotVisuals();
      return;
    }

    // 발사!
    launchFruit(vec.vx, vec.vy);
    resetSlingshotVisuals();

    // 다음 과일 퐁! 솟아오르는 리로드 애니메이션
    slingshotFruit.classList.add('reloading');
    setTimeout(() => {
      slingshotFruit.classList.remove('reloading');
    }, 350);
  }

  function getPointerPos(e) {
    const stageRect = stageElem.getBoundingClientRect();
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    return {
      x: clientX - stageRect.left,
      y: clientY - stageRect.top
    };
  }

  // 발사대 이벤트 바인딩
  slingshotFruit.addEventListener('mousedown', onDragStart);
  window.addEventListener('mousemove', onDragMove);
  window.addEventListener('mouseup', onDragEnd);

  slingshotFruit.addEventListener('touchstart', onDragStart, { passive: false });
  window.addEventListener('touchmove', onDragMove, { passive: false });
  window.addEventListener('touchend', onDragEnd);

  /* ========================================================
     8. 과일 비행 및 충돌 판정 (2.5D 깊이감 물리)
     ======================================================== */
  function launchFruit(vx, vy) {
    gameState.thrownCount++;
    hudThrown.textContent = gameState.thrownCount;

    sounds.playThrow();

    gameState.activeFruits.push({
      x: originX,
      y: originY,
      vx: vx * 0.9,
      vy: vy * 0.9,
      gravity: 0.35,
      z: 0.1,
      vz: 0.038,
      emoji: gameState.selectedFruit.emoji,
      color: gameState.selectedFruit.color,
      splatColor: gameState.selectedFruit.splatColor,
      rotation: 0,
      vRot: (Math.random() - 0.5) * 0.25,
      scale: 1.5,
      hasHit: false
    });
  }

  /* ========================================================
     9. 명중 및 과일즙 자국(Splat!) 이펙트
     ======================================================== */
  function triggerHit(hitX, hitY, fruit) {
    gameState.hitCount++;
    hudHit.textContent = gameState.hitCount;

    sounds.playSplat();

    // 캐릭터 피격 리액션
    setCharacterFace('hit');
    setTimeout(() => {
      setCharacterFace('idle');
    }, 1500);

    // 1~2초간 캐릭터 위에 남는 과일즙 데칼 생성
    createSplatterDecal(hitX, hitY, fruit.splatColor);

    // 파티클 폭발 이펙트
    createJuiceParticles(hitX, hitY, fruit.color);

    // 칭찬 배너
    showComboBanner();
  }

  function createSplatterDecal(screenX, screenY, color) {
    const charRect = document.getElementById('target-character-wrapper').getBoundingClientRect();
    const stageRect = stageElem.getBoundingClientRect();

    const relativeX = screenX - (charRect.left - stageRect.left);
    const relativeY = screenY - (charRect.top - stageRect.top);

    const decal = document.createElement('div');
    decal.className = 'splatter-decal';
    decal.style.left = `${relativeX}px`;
    decal.style.top = `${relativeY}px`;

    const size = Math.floor(Math.random() * 25) + 70;
    const rot = Math.floor(Math.random() * 360);

    decal.innerHTML = `
      <svg width="${size}" height="${size}" viewBox="0 0 100 100" style="transform: rotate(${rot}deg)">
        <path d="M 50,25 Q 70,15 75,35 Q 92,42 80,65 Q 85,88 62,82 Q 40,95 28,78 Q 10,70 24,50 Q 15,25 50,25 Z" fill="${color}" />
        <circle cx="88" cy="28" r="4.5" fill="${color}" />
        <circle cx="92" cy="72" r="3.5" fill="${color}" />
        <circle cx="15" cy="85" r="5" fill="${color}" />
        <circle cx="35" cy="12" r="4" fill="${color}" />
        <circle cx="12" cy="38" r="3" fill="${color}" />
        <ellipse cx="44" cy="40" rx="8" ry="5" fill="#ffffff" opacity="0.45" />
      </svg>
    `;

    splatterLayer.appendChild(decal);

    // 1.5초 후 페이드아웃, 2초 후 제거
    setTimeout(() => {
      decal.classList.add('fading');
    }, 1500);

    setTimeout(() => {
      if (decal.parentNode) {
        decal.parentNode.removeChild(decal);
      }
    }, 2050);
  }

  const juiceParticles = [];
  function createJuiceParticles(x, y, color) {
    for (let i = 0; i < 24; i++) {
      const speed = Math.random() * 7 + 2;
      const angle = Math.random() * Math.PI * 2;
      juiceParticles.push({
        x: x,
        y: y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 1.5,
        radius: Math.random() * 5 + 3,
        color: color,
        alpha: 1,
        decay: Math.random() * 0.03 + 0.02
      });
    }
  }

  function showComboBanner() {
    const compliments = ['🍓 NICE SHOT!', '🎯 PERFECT!', '✨ 대박 상큼해!', '💖 명중 성공!', '🎉 짜릿한 샷!'];
    const text = compliments[Math.floor(Math.random() * compliments.length)];
    comboBanner.textContent = text;
    comboBanner.classList.remove('hidden');

    clearTimeout(comboBanner._timer);
    comboBanner._timer = setTimeout(() => {
      comboBanner.classList.add('hidden');
    }, 1200);
  }

  /* ========================================================
     10. 메인 게임 루프 (60FPS Canvas)
     ======================================================== */
  function gameLoop() {
    requestAnimationFrame(gameLoop);

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    if (gameState.isPaused || !gameState.isPlaying) return;

    // 조준선 렌더링
    if (isDragging) {
      renderAimGuide();
    }

    const charElem = document.getElementById('target-character-wrapper');
    let targetBox = null;
    if (charElem && stageElem) {
      const cRect = charElem.getBoundingClientRect();
      const sRect = stageElem.getBoundingClientRect();
      targetBox = {
        x: cRect.left - sRect.left,
        y: cRect.top - sRect.top,
        width: cRect.width,
        height: cRect.height
      };
    }

    // 날아가는 과일들 업데이트 및 렌더링
    for (let i = gameState.activeFruits.length - 1; i >= 0; i--) {
      const f = gameState.activeFruits[i];

      f.x += f.vx;
      f.y += f.vy;
      f.vy += f.gravity;
      f.z += f.vz;
      f.rotation += f.vRot;

      f.scale = Math.max(0.65, 1.5 - f.z * 0.85);

      // 목표 깊이(z >= 0.85)에서 타겟 충돌 검사
      if (f.z >= 0.85 && f.z <= 1.15 && !f.hasHit && targetBox) {
        if (
          f.x >= targetBox.x + 15 &&
          f.x <= targetBox.x + targetBox.width - 15 &&
          f.y >= targetBox.y + 10 &&
          f.y <= targetBox.y + targetBox.height - 10
        ) {
          f.hasHit = true;
          triggerHit(f.x, f.y, f);
          gameState.activeFruits.splice(i, 1);
          continue;
        }
      }

      // 목표 깊이를 지나쳐 벽에 부딪힘
      if (f.z >= 1.15 && !f.hasHit) {
        f.hasHit = true;
        sounds.playMiss();
        gameState.activeFruits.splice(i, 1);
        continue;
      }

      // 화면 완전히 밖으로 벗어났을 때 제거
      if (f.y > canvas.height + 100 || f.x < -100 || f.x > canvas.width + 100) {
        gameState.activeFruits.splice(i, 1);
        continue;
      }

      ctx.save();
      ctx.translate(f.x, f.y);
      ctx.rotate(f.rotation);
      ctx.scale(f.scale, f.scale);
      ctx.font = '36px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(f.emoji, 0, 0);
      ctx.restore();
    }

    // 파티클 업데이트 및 렌더링
    for (let i = juiceParticles.length - 1; i >= 0; i--) {
      const p = juiceParticles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.25;
      p.alpha -= p.decay;

      if (p.alpha <= 0) {
        juiceParticles.splice(i, 1);
        continue;
      }

      ctx.save();
      ctx.globalAlpha = p.alpha;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  // 조준 가이드 궤적 점선
  function renderAimGuide() {
    let dx = dragCurrentX - dragStartX;
    let dy = dragCurrentY - dragStartY;
    const vec = getThrowVector(dx, dy);
    if (!vec || vec.dist < 15) return;

    let simX = originX;
    let simY = originY;
    let simVx = vec.vx * 0.9;
    let simVy = vec.vy * 0.9;

    ctx.save();
    ctx.fillStyle = gameState.selectedFruit.color || '#ff3377';
    for (let step = 0; step < 18; step++) {
      simX += simVx * 1.4;
      simY += simVy * 1.4;
      simVy += 0.35 * 1.4;

      const dotRadius = Math.max(2.5, 7 - step * 0.28);
      ctx.beginPath();
      ctx.arc(simX, simY, dotRadius, 0, Math.PI * 2);
      ctx.globalAlpha = Math.max(0.25, 1 - step * 0.05);
      ctx.fill();
    }
    ctx.restore();
  }

  /* ========================================================
     11. 모달 및 결과 정산 시스템
     ======================================================== */
  function pauseGame() {
    if (!gameState.isPlaying) return;
    gameState.isPaused = true;
    modalPause.classList.remove('hidden');
    sounds.playClick();
  }

  function resumeGame() {
    gameState.isPaused = false;
    modalPause.classList.add('hidden');
    sounds.playClick();
  }

  function finishGame() {
    gameState.isPlaying = false;
    gameState.isPaused = false;
    modalPause.classList.add('hidden');

    sounds.playFanfare();

    const thrown = gameState.thrownCount;
    const hit = gameState.hitCount;
    const accuracy = thrown > 0 ? Math.round((hit / thrown) * 100) : 0;

    document.getElementById('result-thrown').textContent = thrown;
    document.getElementById('result-hit').textContent = hit;
    document.getElementById('result-accuracy').textContent = `${accuracy}%`;

    let rank = '🍓 과일 초보 슈터';
    if (thrown === 0) {
      rank = '🍊 과일 아끼기 대장';
    } else if (accuracy >= 85) {
      rank = '🏆 전설의 과일 명사수 슈!';
    } else if (accuracy >= 60) {
      rank = '🌟 새콤달콤 슈팅 마스터';
    } else if (accuracy >= 35) {
      rank = '🍉 퐁퐁 과일 저격수';
    } else {
      rank = '🍌 통통 튀는 과일 장난꾸러기';
    }
    document.getElementById('result-rank').textContent = rank;

    modalGameover.classList.remove('hidden');
  }

  /* ========================================================
     12. UI 버튼 이벤트 리스너 등록
     ======================================================== */
  function setupEventListeners() {
    const audioBtn = document.getElementById('audio-toggle');
    audioBtn.addEventListener('click', () => {
      sounds.enabled = !sounds.enabled;
      audioBtn.textContent = sounds.enabled ? '🔊' : '🔇';
      sounds.playClick();
    });

    // 화면 1 -> 화면 2
    document.getElementById('btn-to-char').addEventListener('click', () => {
      renderCharList();
      showScreen('char');
    });

    // 화면 2 -> 화면 1
    document.getElementById('btn-back-to-fruit').addEventListener('click', () => {
      showScreen('fruit');
    });

    // 화면 2 -> 화면 3
    document.getElementById('btn-to-stage').addEventListener('click', () => {
      renderStageList();
      showScreen('stage');
    });

    // 화면 3 -> 화면 2
    document.getElementById('btn-back-to-char').addEventListener('click', () => {
      showScreen('char');
    });

    // 화면 3 -> 화면 4 (가이드)
    document.getElementById('btn-to-guide').addEventListener('click', () => {
      updateGuideInfo();
      showScreen('guide');
    });

    // 화면 4 -> 화면 3
    document.getElementById('btn-back-to-stage-from-guide').addEventListener('click', () => {
      showScreen('stage');
    });

    // 화면 4 -> 화면 5 (게임 시작!)
    document.getElementById('btn-start-game').addEventListener('click', () => {
      sounds.playClick();
      startNewGame();
    });

    // 게임 중 일시정지 & 종료 버튼
    document.getElementById('btn-pause').addEventListener('click', pauseGame);
    document.getElementById('btn-quit').addEventListener('click', finishGame);

    // 일시정지 모달 버튼들
    document.getElementById('btn-resume').addEventListener('click', resumeGame);
    document.getElementById('btn-restart-game').addEventListener('click', startNewGame);
    document.getElementById('btn-to-main').addEventListener('click', () => {
      gameState.isPlaying = false;
      modalPause.classList.add('hidden');
      showScreen('fruit');
    });

    // 게임 종료 모달 버튼들
    document.getElementById('btn-play-again').addEventListener('click', startNewGame);
    document.getElementById('btn-result-to-main').addEventListener('click', () => {
      modalGameover.classList.add('hidden');
      showScreen('fruit');
    });
  }

  /* ========================================================
     13. 초기 실행
     ======================================================== */
  renderFruitList();
  setupEventListeners();
  requestAnimationFrame(gameLoop);

})();
