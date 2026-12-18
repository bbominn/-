/**
 * AI CAFE – 레시피 대모험
 * 메인 게임 엔진, 60fps 캔버스 렌더링, 충돌/이동, 파티클/컨페티, 화면 전환 및 상태 관리
 */
(function (global) {
  'use strict';

  const AICafe = (global.AICafe = global.AICafe || {});

  const STATE = {
    MAIN: 'main',
    PLAYING: 'playing',
    RESULT: 'result',
  };

  let currentState = STATE.MAIN;
  let config = null;
  let maze = null;
  let demoMaze = null;

  // 플레이어 상태
  const player = {
    x: 1.5,
    y: 1.5,
    dir: 'down',
    walkTime: 0,
    moving: false,
    stepSoundTimer: 0,
    dustTimer: 0,
    invulnTimer: 0,
    inPuddle: false,
    speedBoostTimer: 0,
    shieldTimer: 0,
    warpCooldown: 0,
    lastPortalId: null,
  };

  // 인벤토리 상태
  let inventory = createEmptyInventory();

  function createEmptyInventory() {
    return {
      base: null,
      flavor: null,
      toppings: [],
      ice: null,
      collectedIds: new Set(),
    };
  }

  // 타이머 및 라운드 상태
  let timeRemaining = 45;
  let lastWarningSecond = 11;
  let cafeWasReady = false;
  let roundFinished = false;
  let animTime = 0;
  let lastFrameTs = 0;

  // 차단 토스트 쿨다운 (같은 비활성 재료에 계속 닿을 때 도배 방지)
  let lastBlockedKey = '';
  let lastBlockedAt = 0;

  // 입력 키 상태 (e.code 기반 - 한글 IME 상태에서도 WASD 완벽 작동!)
  const keys = {
    up: false,
    down: false,
    left: false,
    right: false,
  };

  // 파티클 & 플로팅 텍스트 & 컨페티
  let particles = [];
  let floatingTexts = [];
  let confettiPieces = [];

  // 캔버스 및 렌더러 참조
  let mazeCanvas = null;
  let mazeCtx = null;
  let bgCanvas = null;
  let bgCtx = null;
  let confettiCanvas = null;
  let confettiCtx = null;
  let hudCupRenderer = null;
  let resultCupRenderer = null;

  // 타일 픽셀 크기 (동적 계산)
  let tileRenderSize = 40;
  let offsetX = 0;
  let offsetY = 0;

  // =========================================================================
  // 초기화
  // =========================================================================
  function init() {
    AICafe.Sprites.init();
    AICafe.Audio.init();
    config = AICafe.Data.loadConfig();

    mazeCanvas = document.getElementById('maze-canvas');
    mazeCtx = mazeCanvas.getContext('2d');
    bgCanvas = document.getElementById('main-bg-canvas');
    bgCtx = bgCanvas.getContext('2d');
    confettiCanvas = document.getElementById('confetti-canvas');
    confettiCtx = confettiCanvas.getContext('2d');

    hudCupRenderer = new AICafe.CupRenderer(document.getElementById('hud-cup-canvas'), {
      showStrawWhenReady: false,
    });
    resultCupRenderer = new AICafe.CupRenderer(document.getElementById('result-cup-canvas'), {
      showStrawWhenReady: true,
    });

    // 메인 화면용 데모 미로 생성
    demoMaze = AICafe.Maze.generateMaze(config);

    // UI 픽셀 아이콘 주입
    hydratePixelIcons();

    // 관리자 모듈 초기화
    AICafe.Admin.init((newCfg) => {
      config = newCfg;
      demoMaze = AICafe.Maze.generateMaze(config);
      updateMainMetaBadge();
      if (currentState === STATE.PLAYING && !roundFinished) {
        updateInventoryPanel();
      }
    });

    bindEvents();
    updateAudioButtons();
    updateMainMetaBadge();
    renderGuideEncyclopedia();
    showScreen(STATE.MAIN);

    lastFrameTs = performance.now();
    requestAnimationFrame(loop);
  }

  function hydratePixelIcons() {
    const map = [
      ['icon-title-barista', AICafe.Sprites.getPlayerDataUrl('down', 0, 5)],
      ['icon-title-cafe', AICafe.Sprites.getCafeDataUrl(true, 3)],
      ['icon-hud-clock', AICafe.Sprites.getUiDataUrl('clock', 2)],
      ['icon-hud-cup', AICafe.Sprites.getUiDataUrl('cup_mini', 2)],
      ['icon-btn-admin', AICafe.Sprites.getUiDataUrl('gear', 2)],
    ];
    map.forEach(([id, src]) => {
      const el = document.getElementById(id);
      if (el && src) el.src = src;
    });
  }

  function updateMainMetaBadge() {
    const el = document.getElementById('main-rule-summary');
    if (!el) return;
    const preset = AICafe.Data.MAZE_PRESETS[config.difficulty] || AICafe.Data.MAZE_PRESETS.normal;
    el.textContent = `제한 시간 ${config.timeLimit}초 · 미로 ${preset.label} · 베이스 1 + 맛 1 + 토핑 최대 3 (+얼음)`;
  }

  // =========================================================================
  // 이벤트 바인딩
  // =========================================================================
  function bindEvents() {
    // 메인 화면 버튼
    document.getElementById('btn-start-game').addEventListener('click', () => {
      AICafe.Audio.ensureContext();
      AICafe.Audio.playClick();
      startNewGame();
    });

    document.getElementById('btn-how-to-play').addEventListener('click', () => {
      AICafe.Audio.ensureContext();
      AICafe.Audio.playClick();
      renderGuideEncyclopedia();
      document.getElementById('modal-guide').classList.remove('hidden');
    });

    document.getElementById('btn-guide-close').addEventListener('click', () => {
      AICafe.Audio.playClick();
      document.getElementById('modal-guide').classList.add('hidden');
    });

    document.getElementById('btn-guide-start').addEventListener('click', () => {
      AICafe.Audio.ensureContext();
      AICafe.Audio.playClick();
      document.getElementById('modal-guide').classList.add('hidden');
      startNewGame();
    });

    document.getElementById('modal-guide').addEventListener('click', (e) => {
      if (e.target.id === 'modal-guide') {
        document.getElementById('modal-guide').classList.add('hidden');
      }
    });

    document.getElementById('btn-open-admin').addEventListener('click', () => {
      AICafe.Audio.ensureContext();
      AICafe.Audio.playClick();
      AICafe.Admin.open('general');
    });

    document.getElementById('btn-hud-admin').addEventListener('click', () => {
      AICafe.Audio.playClick();
      AICafe.Admin.open('orders');
    });

    // 게임 화면 버튼
    document.getElementById('btn-hud-home').addEventListener('click', () => {
      AICafe.Audio.playClick();
      returnToMain();
    });

    document.getElementById('btn-hud-retry').addEventListener('click', () => {
      AICafe.Audio.playClick();
      startNewGame();
    });

    // 결과 화면 버튼
    document.getElementById('btn-result-restart').addEventListener('click', () => {
      AICafe.Audio.playClick();
      startNewGame();
    });

    document.getElementById('btn-result-home').addEventListener('click', () => {
      AICafe.Audio.playClick();
      returnToMain();
    });

    document.getElementById('btn-result-orders').addEventListener('click', () => {
      AICafe.Audio.playClick();
      AICafe.Admin.open('orders');
    });

    // BGM / SFX 토글 (메인 + 게임 HUD 공용 동기화)
    document.querySelectorAll('.btn-toggle-bgm').forEach((btn) => {
      btn.addEventListener('click', () => {
        AICafe.Audio.ensureContext();
        AICafe.Audio.setBgmEnabled(!AICafe.Audio.isBgmOn());
        AICafe.Audio.playClick();
        updateAudioButtons();
      });
    });

    document.querySelectorAll('.btn-toggle-sfx').forEach((btn) => {
      btn.addEventListener('click', () => {
        AICafe.Audio.ensureContext();
        AICafe.Audio.setSfxEnabled(!AICafe.Audio.isSfxOn());
        if (AICafe.Audio.isSfxOn()) AICafe.Audio.playClick();
        updateAudioButtons();
      });
    });

    // 전체 화면 토글
    document.querySelectorAll('.btn-toggle-fullscreen').forEach((btn) => {
      btn.addEventListener('click', toggleFullscreen);
    });

    // 키보드 입력 처리 (방향키 / WASD + 스크롤 방지)
    global.addEventListener('keydown', handleKeyDown, { passive: false });
    global.addEventListener('keyup', handleKeyUp);
    global.addEventListener('blur', clearKeys);
  }

  function isTypingInForm(target) {
    if (!target) return false;
    const tag = target.tagName;
    return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable;
  }

  function isModalOpen() {
    return (
      !document.getElementById('modal-admin').classList.contains('hidden') ||
      !document.getElementById('modal-guide').classList.contains('hidden')
    );
  }

  function handleKeyDown(e) {
    if (isTypingInForm(e.target)) return;

    // 방향키 및 스페이스바 브라우저 스크롤 완전 차단
    if (
      ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code) ||
      ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)
    ) {
      e.preventDefault();
    }

    if (e.code === 'Escape' && isModalOpen()) {
      document.getElementById('modal-admin').classList.add('hidden');
      document.getElementById('modal-guide').classList.add('hidden');
      return;
    }

    if (isModalOpen()) return;

    // 게임 중 이동 키
    if (currentState === STATE.PLAYING && !roundFinished) {
      if (e.code === 'ArrowUp' || e.code === 'KeyW') keys.up = true;
      if (e.code === 'ArrowDown' || e.code === 'KeyS') keys.down = true;
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') keys.left = true;
      if (e.code === 'ArrowRight' || e.code === 'KeyD') keys.right = true;
    }
  }

  function handleKeyUp(e) {
    if (e.code === 'ArrowUp' || e.code === 'KeyW') keys.up = false;
    if (e.code === 'ArrowDown' || e.code === 'KeyS') keys.down = false;
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') keys.left = false;
    if (e.code === 'ArrowRight' || e.code === 'KeyD') keys.right = false;
  }

  function clearKeys() {
    keys.up = false;
    keys.down = false;
    keys.left = false;
    keys.right = false;
  }

  function toggleFullscreen() {
    AICafe.Audio.playClick();
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
    } else {
      document.exitFullscreen().catch(() => {});
    }
  }

  function updateAudioButtons() {
    const bgmOn = AICafe.Audio.isBgmOn();
    const sfxOn = AICafe.Audio.isSfxOn();

    document.querySelectorAll('.btn-toggle-bgm').forEach((btn) => {
      btn.classList.toggle('muted', !bgmOn);
      btn.textContent = bgmOn ? 'BGM ON' : 'BGM OFF';
    });

    document.querySelectorAll('.btn-toggle-sfx').forEach((btn) => {
      btn.classList.toggle('muted', !sfxOn);
      btn.textContent = sfxOn ? '효과음 ON' : '효과음 OFF';
    });
  }

  // =========================================================================
  // 화면 전환 및 게임 시작/종료
  // =========================================================================
  function showScreen(screenName) {
    currentState = screenName;
    document.getElementById('screen-main').classList.toggle('active', screenName === STATE.MAIN);
    document.getElementById('screen-game').classList.toggle('active', screenName === STATE.PLAYING);
    document.getElementById('screen-result').classList.toggle('active', screenName === STATE.RESULT);
  }

  function returnToMain() {
    clearKeys();
    roundFinished = true;
    AICafe.Audio.stopBgm();
    confettiPieces = [];
    demoMaze = AICafe.Maze.generateMaze(config);
    updateMainMetaBadge();
    showScreen(STATE.MAIN);
  }

  function startNewGame() {
    config = AICafe.Data.loadConfig();
    clearKeys();
    roundFinished = false;
    cafeWasReady = false;
    particles = [];
    floatingTexts = [];
    confettiPieces = [];
    inventory = createEmptyInventory();

    // 새 무작위 미로 생성 (BFS 연결성 검증 완료)
    maze = AICafe.Maze.generateMaze(config);

    // 플레이어 시작 위치
    player.x = maze.start.x + 0.5;
    player.y = maze.start.y + 0.5;
    player.dir = 'down';
    player.walkTime = 0;
    player.moving = false;
    player.stepSoundTimer = 0;
    player.dustTimer = 0;
    player.invulnTimer = 0;
    player.inPuddle = false;
    player.speedBoostTimer = 0;
    player.shieldTimer = 0;
    player.warpCooldown = 0;
    player.lastPortalId = null;

    // 타이머 초기화
    timeRemaining = config.timeLimit || 45;
    lastWarningSecond = 11;

    // 컵 초기화
    hudCupRenderer.reset();

    // 캔버스 타일 스케일 계산
    computeMazeLayout();

    // UI 갱신
    updateTimerDisplay();
    updateInventoryPanel();
    updateObjectiveBanner();
    hideGameToast();

    showScreen(STATE.PLAYING);
    AICafe.Audio.startBgm();
  }

  function computeMazeLayout() {
    if (!maze || !mazeCanvas) return;
    const cw = mazeCanvas.width;
    const ch = mazeCanvas.height;
    const rawSize = Math.floor(Math.min(cw / maze.cols, ch / maze.rows));
    // 픽셀 아트가 최대한 또렷하게 보이도록 짝수 크기 유지
    tileRenderSize = Math.max(24, rawSize - (rawSize % 2));
    offsetX = Math.floor((cw - tileRenderSize * maze.cols) / 2);
    offsetY = Math.floor((ch - tileRenderSize * maze.rows) / 2);
  }

  // =========================================================================
  // 게임 방법 도감 렌더링
  // =========================================================================
  function renderGuideEncyclopedia() {
    const grid = document.getElementById('guide-ingredients-grid');
    if (!grid) return;

    const groups = [
      { cat: 'base', title: '음료 베이스 (최대 1종 · 필수)' },
      { cat: 'flavor', title: '맛 재료 (최대 1종 · 필수)' },
      { cat: 'topping', title: '토핑 (최대 3종 · 선택)' },
      { cat: 'ice', title: '추가 재료 (토핑 제한 별도)' },
    ];

    grid.innerHTML = groups
      .map((g) => {
        const items = config.ingredients.filter((i) => i.category === g.cat && i.enabled !== false);
        const cards = items
          .map((item) => {
            const url = AICafe.Sprites.getIngredientDataUrl(item, 3);
            return `
              <div class="guide-ing-chip">
                <img src="${url}" class="pixel-img" alt="${item.name}">
                <span>${item.name}</span>
              </div>
            `;
          })
          .join('');
        return `
          <div class="guide-ing-group">
            <div class="guide-ing-group-title">${g.title}</div>
            <div class="guide-ing-list">${cards || '<span class="muted-text">활성 재료 없음</span>'}</div>
          </div>
        `;
      })
      .join('');

    // 조합 안내 갱신
    const pairingBox = document.getElementById('guide-pairing-rules');
    if (pairingBox) {
      const bases = config.ingredients.filter((i) => i.category === 'base' && i.enabled !== false);
      pairingBox.innerHTML = bases
        .map((b) => {
          const rule = config.pairings[b.id] || { flavors: [] };
          const names = (rule.flavors || [])
            .map((fid) => config.ingredients.find((x) => x.id === fid))
            .filter((x) => x && x.enabled !== false)
            .map((x) => x.name);
          return `<div class="guide-pair-line"><strong>${b.name}</strong> → ${names.join(', ') || '설정된 맛 없음'}</div>`;
        })
        .join('');
    }
  }

  // =========================================================================
  // 게임 루프
  // =========================================================================
  function loop(ts) {
    const dt = Math.min(0.05, Math.max(0.001, (ts - lastFrameTs) / 1000));
    lastFrameTs = ts;
    animTime += dt;

    if (currentState === STATE.MAIN) {
      renderMainBackground();
    } else if (currentState === STATE.PLAYING) {
      updateGame(dt);
      renderGame();
      hudCupRenderer.update(dt, inventory);
      hudCupRenderer.render(inventory);
    } else if (currentState === STATE.RESULT) {
      resultCupRenderer.update(dt, inventory);
      resultCupRenderer.render(inventory);
      updateAndRenderConfetti(dt);
    }

    requestAnimationFrame(loop);
  }

  // =========================================================================
  // 게임 로직 업데이트 (이동, 충돌, 재료 획득, 타이머, 출구 탈출)
  // =========================================================================
  function isTileWalkable(tx, ty) {
    if (!maze) return false;
    if (tx < 0 || ty < 0 || tx >= maze.cols || ty >= maze.rows) return false;
    return maze.grid[ty][tx] === AICafe.Maze.CELL.PATH;
  }

  function canStandAt(px, py) {
    const r = 0.28; // 플레이어 충돌 반경 (타일 단위, 벽 통과 절대 불가 + 부드러운 코너 회전)
    return (
      isTileWalkable(Math.floor(px - r), Math.floor(py - r)) &&
      isTileWalkable(Math.floor(px + r), Math.floor(py - r)) &&
      isTileWalkable(Math.floor(px - r), Math.floor(py + r)) &&
      isTileWalkable(Math.floor(px + r), Math.floor(py + r))
    );
  }

  function updateGame(dt) {
    if (roundFinished || isModalOpen()) return;

    // 1. 타이머 감소
    timeRemaining -= dt;
    if (timeRemaining <= 10 && timeRemaining > 0) {
      const secCeil = Math.ceil(timeRemaining);
      if (secCeil < lastWarningSecond) {
        lastWarningSecond = secCeil;
        AICafe.Audio.playCountdownTick(secCeil <= 5);
      }
    }
    if (timeRemaining <= 0) {
      timeRemaining = 0;
      updateTimerDisplay();
      finishGame(false);
      return;
    }
    updateTimerDisplay();

    // 2. 플레이어 무적·부스터·워프 쿨다운 & 진흙 웅덩이 감속 체크
    if (player.invulnTimer > 0) {
      player.invulnTimer = Math.max(0, player.invulnTimer - dt);
    }
    if (player.speedBoostTimer > 0) {
      player.speedBoostTimer = Math.max(0, player.speedBoostTimer - dt);
    }
    if (player.shieldTimer > 0) {
      player.shieldTimer = Math.max(0, player.shieldTimer - dt);
    }
    if (player.warpCooldown > 0) {
      player.warpCooldown = Math.max(0, player.warpCooldown - dt);
    }
    updateActiveBuffsBar();

    const curTileX = Math.floor(player.x);
    const curTileY = Math.floor(player.y);
    const onPuddleNow = (maze.puddles || []).some(
      (p) => p.x === curTileX && p.y === curTileY
    );
    const slowedByPuddle = onPuddleNow && player.shieldTimer <= 0;
    if (slowedByPuddle && !player.inPuddle) {
      AICafe.Audio.playSlowSquelch();
      floatingTexts.push({
        x: player.x,
        y: player.y - 0.35,
        text: '진흙! 감속',
        color: '#FFD08A',
        life: 0.9,
        maxLife: 0.9,
      });
    }
    player.inPuddle = slowedByPuddle;

    // 3. 플레이어 이동 및 코너 어시스트 충돌 처리
    let dx = 0;
    let dy = 0;
    if (keys.left) dx -= 1;
    if (keys.right) dx += 1;
    if (keys.up) dy -= 1;
    if (keys.down) dy += 1;

    if (dx !== 0 || dy !== 0) {
      player.moving = true;
      const animRate = player.speedBoostTimer > 0 ? 14 : slowedByPuddle ? 5.5 : 9.5;
      player.walkTime += dt * animRate;

      // 방향 우선순위 결정
      if (Math.abs(dx) >= Math.abs(dy)) {
        player.dir = dx < 0 ? 'left' : 'right';
      } else {
        player.dir = dy < 0 ? 'up' : 'down';
      }

      const len = Math.hypot(dx, dy);
      dx /= len;
      dy /= len;

      const preset = AICafe.Data.MAZE_PRESETS[config.difficulty] || AICafe.Data.MAZE_PRESETS.normal;
      const baseSpeed = preset.playerSpeed || 5.4;
      let speed = baseSpeed;
      if (player.speedBoostTimer > 0) speed *= 1.55;
      if (slowedByPuddle) speed *= 0.45;
      const moveX = dx * speed * dt;
      const moveY = dy * speed * dt;

      // X축 이동 + 수직 코너 어시스트 (현재 타일 내 어디서든 열린 골목 중심으로 부드럽게 정렬)
      if (moveX !== 0) {
        const nextX = player.x + moveX;
        if (canStandAt(nextX, player.y)) {
          player.x = nextX;
        } else {
          const curRow = Math.floor(player.y);
          const centerY = curRow + 0.5;
          const targetCol = Math.floor(player.x) + Math.sign(moveX);
          if (isTileWalkable(targetCol, curRow) && Math.abs(player.y - centerY) > 0.001) {
            const nudge = Math.sign(centerY - player.y) * Math.min(Math.abs(centerY - player.y), speed * dt);
            if (canStandAt(player.x, player.y + nudge)) {
              player.y += nudge;
            }
          }
        }
      }

      // Y축 이동 + 수평 코너 어시스트
      if (moveY !== 0) {
        const nextY = player.y + moveY;
        if (canStandAt(player.x, nextY)) {
          player.y = nextY;
        } else {
          const curCol = Math.floor(player.x);
          const centerX = curCol + 0.5;
          const targetRow = Math.floor(player.y) + Math.sign(moveY);
          if (isTileWalkable(curCol, targetRow) && Math.abs(player.x - centerX) > 0.001) {
            const nudge = Math.sign(centerX - player.x) * Math.min(Math.abs(centerX - player.x), speed * dt);
            if (canStandAt(player.x + nudge, player.y)) {
              player.x += nudge;
            }
          }
        }
      }

      // 발소리 및 발밑 모래 먼지
      player.stepSoundTimer -= dt;
      if (player.stepSoundTimer <= 0) {
        player.stepSoundTimer = 0.24;
        AICafe.Audio.playStep();
      }
      player.dustTimer -= dt;
      if (player.dustTimer <= 0) {
        player.dustTimer = player.speedBoostTimer > 0 ? 0.06 : 0.14;
        if (player.speedBoostTimer > 0) {
          particles.push({
            x: player.x + (Math.random() - 0.5) * 0.28,
            y: player.y + 0.12,
            vx: (Math.random() - 0.5) * 0.6,
            vy: -0.5 - Math.random() * 0.4,
            size: 4,
            color: Math.random() < 0.5 ? '#FFE45E' : '#FFFFFF',
            life: 0.34,
            maxLife: 0.34,
          });
        } else {
          spawnDust(player.x, player.y + 0.32);
        }
      }
    } else {
      player.moving = false;
      player.walkTime = 0;
    }

    // 4. 순찰 커피 슬라임(움직이는 장애물) 이동 및 충돌 처리
    updateSlimes(dt);

    // 4.5 부스터 아이템 획득 체크 (스피드샷 / +5초 시계 / 방어막)
    checkBoosters();

    // 4.6 랜덤 순간이동 구멍(워프 홀) 체크
    checkPortals();

    // 5. 재료 아이템 충돌(획득) 체크
    for (const item of maze.items) {
      if (item.collected) continue;
      const dist = Math.hypot(player.x - (item.x + 0.5), player.y - (item.y + 0.5));
      if (dist < 0.58) {
        handleTouchIngredient(item);
      }
    }

    // 6. 출구(작은 카페 건물) 도착 체크
    const exitDist = Math.hypot(player.x - (maze.exit.x + 0.5), player.y - (maze.exit.y + 0.5));
    if (exitDist < 0.62) {
      if (inventory.base && inventory.flavor) {
        finishGame(true);
        return;
      } else {
        const now = performance.now();
        if (lastBlockedKey !== 'cafe_locked' || now - lastBlockedAt > 1800) {
          lastBlockedKey = 'cafe_locked';
          lastBlockedAt = now;
          AICafe.Audio.playBlocked();
          const missing = [];
          if (!inventory.base) missing.push('음료 베이스');
          if (!inventory.flavor) missing.push('맛 재료');
          showGameToast(`출구 잠김! 먼저 ${missing.join('와 ')}을(를) 획득해 주세요!`, 'warn');
        }
      }
    }

    // 7. 파티클 및 플로팅 텍스트 업데이트
    updateParticles(dt);
  }

  function updateSlimes(dt) {
    if (!maze || !Array.isArray(maze.slimes)) return;
    const dirs = [
      { dx: 1, dy: 0 },
      { dx: -1, dy: 0 },
      { dx: 0, dy: 1 },
      { dx: 0, dy: -1 },
    ];

    for (const s of maze.slimes) {
      s.animPhase += dt * 5.5;
      const step = s.speed * dt;
      const nextX = s.x + s.dx * step;
      const nextY = s.y + s.dy * step;

      const curCol = Math.floor(s.x);
      const curRow = Math.floor(s.y);
      const centerX = curCol + 0.5;
      const centerY = curRow + 0.5;

      // 타일 중심을 지나거나 다음 칸이 벽이면 방향 결정
      const crossedCenter =
        (s.dx > 0 && s.x <= centerX && nextX >= centerX) ||
        (s.dx < 0 && s.x >= centerX && nextX <= centerX) ||
        (s.dy > 0 && s.y <= centerY && nextY >= centerY) ||
        (s.dy < 0 && s.y >= centerY && nextY <= centerY);

      const aheadCol = curCol + s.dx;
      const aheadRow = curRow + s.dy;
      const aheadBlocked =
        !isTileWalkable(aheadCol, aheadRow) ||
        (aheadCol === maze.exit.x && aheadRow === maze.exit.y) ||
        (aheadCol === maze.start.x && aheadRow === maze.start.y);

      if (crossedCenter || aheadBlocked) {
        s.x = centerX;
        s.y = centerY;

        const validDirs = dirs.filter((d) => {
          const nx = curCol + d.dx;
          const ny = curRow + d.dy;
          if (!isTileWalkable(nx, ny)) return false;
          if (nx === maze.exit.x && ny === maze.exit.y) return false;
          if (nx === maze.start.x && ny === maze.start.y) return false;
          return true;
        });

        if (validDirs.length > 0) {
          // 되돌아가기보다는 직진/회전 우선
          const nonReverse = validDirs.filter((d) => !(d.dx === -s.dx && d.dy === -s.dy));
          const pool = nonReverse.length > 0 ? nonReverse : validDirs;
          const pick = pool[Math.floor(Math.random() * pool.length)];
          s.dx = pick.dx;
          s.dy = pick.dy;
        } else {
          s.dx = -s.dx;
          s.dy = -s.dy;
        }
      } else {
        s.x = nextX;
        s.y = nextY;
      }

      // 플레이어와 충돌 체크 (방어막 활성 시 1회 방어, 아니면 -3초 페널티)
      if (player.invulnTimer <= 0) {
        const dPlayer = Math.hypot(player.x - s.x, player.y - s.y);
        if (dPlayer < 0.52) {
          player.invulnTimer = 1.7;
          if (player.shieldTimer > 0) {
            player.shieldTimer = 0;
            AICafe.Audio.playShieldBlock();
            spawnSparkles(player.x, player.y, '#66D9FF', 16);
            floatingTexts.push({
              x: player.x,
              y: player.y - 0.3,
              text: '방어막 방어!',
              color: '#8CE8FF',
              life: 1.2,
              maxLife: 1.2,
            });
            showGameToast('방어막이 커피 슬라임 공격을 막아 냈어요!', 'good');
          } else {
            timeRemaining = Math.max(0, timeRemaining - 3);
            AICafe.Audio.playHitHazard();
            spawnSparkles(player.x, player.y, '#8B4A27', 12);
            floatingTexts.push({
              x: player.x,
              y: player.y - 0.3,
              text: '-3초!',
              color: '#FF6B7A',
              life: 1.2,
              maxLife: 1.2,
            });
            showGameToast('커피 슬라임과 부딪혔어요! (-3초)', 'warn');
            updateTimerDisplay();
            if (timeRemaining <= 0) {
              finishGame(false);
              return;
            }
          }
        }
      }
    }
  }

  function checkBoosters() {
    if (!maze || !Array.isArray(maze.boosters)) return;
    for (const b of maze.boosters) {
      if (b.collected) continue;
      const dist = Math.hypot(player.x - (b.x + 0.5), player.y - (b.y + 0.5));
      if (dist < 0.58) {
        b.collected = true;
        AICafe.Audio.playBoost();
        spawnSparkles(b.x + 0.5, b.y + 0.5, b.color || '#FFE45E', 18);

        if (b.type === 'speed') {
          player.speedBoostTimer = 5.0;
          floatingTexts.push({
            x: b.x + 0.5,
            y: b.y + 0.15,
            text: '스피드 UP! (5초)',
            color: '#FFE66D',
            life: 1.3,
            maxLife: 1.3,
          });
          showGameToast('에스프레소 스피드샷! 5초간 이동 속도가 빨라져요!', 'open');
        } else if (b.type === 'time') {
          timeRemaining += 5;
          if (timeRemaining > 10) lastWarningSecond = 11;
          updateTimerDisplay();
          floatingTexts.push({
            x: b.x + 0.5,
            y: b.y + 0.15,
            text: '+5초 보너스!',
            color: '#7CF58A',
            life: 1.3,
            maxLife: 1.3,
          });
          showGameToast('보너스 시계 획득! 제한 시간이 5초 늘어났어요!', 'good');
        } else if (b.type === 'shield') {
          player.shieldTimer = 7.0;
          floatingTexts.push({
            x: b.x + 0.5,
            y: b.y + 0.15,
            text: '방어막 ON! (7초)',
            color: '#8CE8FF',
            life: 1.3,
            maxLife: 1.3,
          });
          showGameToast('방어막 활성화! 진흙 감속 무시 + 슬라임 1회 방어!', 'good');
        }
        updateActiveBuffsBar();
      }
    }
  }

  function checkPortals() {
    if (!maze || !Array.isArray(maze.portals) || maze.portals.length < 2) return;

    // 직전에 나온 구멍에서 충분히 벗어났으면 lastPortalId 해제
    if (player.lastPortalId) {
      const prev = maze.portals.find((p) => p.id === player.lastPortalId);
      if (!prev || Math.hypot(player.x - (prev.x + 0.5), player.y - (prev.y + 0.5)) > 0.72) {
        player.lastPortalId = null;
      }
    }

    if (player.warpCooldown > 0) return;

    for (const p of maze.portals) {
      if (p.id === player.lastPortalId) continue;
      const dist = Math.hypot(player.x - (p.x + 0.5), player.y - (p.y + 0.5));
      if (dist < 0.48) {
        const others = maze.portals.filter((other) => other.id !== p.id);
        if (others.length === 0) return;
        const dest = others[Math.floor(Math.random() * others.length)];

        // 입구/출구 양쪽 보라빛 워프 파티클 폭발!
        spawnSparkles(p.x + 0.5, p.y + 0.5, '#C878FF', 18);
        player.x = dest.x + 0.5;
        player.y = dest.y + 0.5;
        player.warpCooldown = 1.4;
        player.lastPortalId = dest.id;
        spawnSparkles(dest.x + 0.5, dest.y + 0.5, '#66E3FF', 22);

        AICafe.Audio.playWarp();
        floatingTexts.push({
          x: dest.x + 0.5,
          y: dest.y + 0.1,
          text: '순간이동!',
          color: '#E0A8FF',
          life: 1.3,
          maxLife: 1.3,
        });
        showGameToast('워프 구멍 통과! 랜덤 구멍으로 순간이동했어요!', 'open');
        break;
      }
    }
  }

  function updateActiveBuffsBar() {
    const bar = document.getElementById('active-buffs-bar');
    if (!bar) return;
    const pills = [];
    if (player.speedBoostTimer > 0) {
      pills.push(`<span class="buff-pill buff-speed">스피드 UP ${player.speedBoostTimer.toFixed(1)}초</span>`);
    }
    if (player.shieldTimer > 0) {
      pills.push(`<span class="buff-pill buff-shield">방어막 ${player.shieldTimer.toFixed(1)}초</span>`);
    }
    bar.innerHTML = pills.join('');
  }

  function handleTouchIngredient(item) {
    const check = AICafe.Data.evaluatePickup(config, inventory, item.ingredient);
    if (!check.ok) {
      const now = performance.now();
      if (lastBlockedKey !== item.uid || now - lastBlockedAt > 1600) {
        lastBlockedKey = item.uid;
        lastBlockedAt = now;
        AICafe.Audio.playBlocked();
        showGameToast(check.reason, 'warn');
      }
      return;
    }

    // 재료 획득 성공!
    item.collected = true;
    const ing = item.ingredient;
    inventory.collectedIds.add(ing.id);

    if (ing.category === 'base') {
      inventory.base = ing;
    } else if (ing.category === 'flavor') {
      inventory.flavor = ing;
    } else if (ing.category === 'topping') {
      inventory.toppings.push(ing);
    } else if (ing.category === 'ice') {
      inventory.ice = ing;
    }

    // 시각 효과 & 효과음 & 컵 담기 애니메이션
    AICafe.Audio.playPickup(ing.category);
    hudCupRenderer.triggerDrop(ing);
    spawnSparkles(item.x + 0.5, item.y + 0.5, ing.color || '#FFE066');
    floatingTexts.push({
      x: item.x + 0.5,
      y: item.y + 0.2,
      text: `+ ${ing.shortName || ing.name}`,
      color: '#FFF9D6',
      life: 1.15,
      maxLife: 1.15,
    });

    showGameToast(`${ing.name} 획득!`, 'good');

    // 베이스 + 맛 재료가 모두 모이면 출구 오픈 연출!
    if (!cafeWasReady && inventory.base && inventory.flavor) {
      cafeWasReady = true;
      AICafe.Audio.playCafeUnlocked();
      spawnSparkles(maze.exit.x + 0.5, maze.exit.y + 0.5, '#FFE066', 24);
      showGameToast('출구 OPEN! 토핑을 더 모으거나 AI CAFE로 탈출하세요!', 'open');
    }

    updateInventoryPanel();
    updateObjectiveBanner();
  }

  // =========================================================================
  // 파티클 & 토스트
  // =========================================================================
  function spawnSparkles(gx, gy, tintColor, count) {
    const n = count || 14;
    for (let i = 0; i < n; i++) {
      const angle = (Math.PI * 2 * i) / n + Math.random() * 0.4;
      const spd = 1.2 + Math.random() * 2.4;
      particles.push({
        x: gx,
        y: gy,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd - 0.6,
        size: i % 2 === 0 ? 4 : 3,
        color: i % 3 === 0 ? '#FFFFFF' : i % 3 === 1 ? '#FFE45E' : tintColor,
        life: 0.55 + Math.random() * 0.35,
        maxLife: 0.9,
      });
    }
  }

  function spawnDust(gx, gy) {
    particles.push({
      x: gx + (Math.random() - 0.5) * 0.25,
      y: gy,
      vx: (Math.random() - 0.5) * 0.5,
      vy: -0.35 - Math.random() * 0.25,
      size: 3,
      color: 'rgba(220, 195, 130, 0.78)',
      life: 0.28,
      maxLife: 0.28,
    });
  }

  function updateParticles(dt) {
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
      if (p.life <= 0) particles.splice(i, 1);
    }
    for (let i = floatingTexts.length - 1; i >= 0; i--) {
      const ft = floatingTexts[i];
      ft.y -= dt * 0.85;
      ft.life -= dt;
      if (ft.life <= 0) floatingTexts.splice(i, 1);
    }
  }

  let gameToastTimer = null;
  function showGameToast(msg, type) {
    const el = document.getElementById('game-toast');
    if (!el) return;
    el.textContent = msg;
    el.className = `game-toast show toast-${type || 'good'}`;
    global.clearTimeout(gameToastTimer);
    gameToastTimer = global.setTimeout(() => {
      el.classList.remove('show');
    }, 2200);
  }

  function hideGameToast() {
    const el = document.getElementById('game-toast');
    if (el) el.classList.remove('show');
  }

  // =========================================================================
  // HUD 업데이트
  // =========================================================================
  function updateTimerDisplay() {
    const el = document.getElementById('hud-timer-value');
    const wrap = document.getElementById('hud-timer-box');
    if (!el || !wrap) return;

    const secs = Math.ceil(timeRemaining);
    el.textContent = `${secs}초`;
    const isDanger = timeRemaining <= 10;
    wrap.classList.toggle('timer-danger', isDanger);
  }

  function updateObjectiveBanner() {
    const el = document.getElementById('hud-objective');
    if (!el) return;

    if (!inventory.base && !inventory.flavor) {
      el.textContent = '목표: 음료 베이스(1)와 맛 재료(1)를 모아 카페로 탈출하세요!';
      el.className = 'hud-objective';
    } else if (!inventory.base) {
      el.textContent = `${inventory.flavor.shortName || inventory.flavor.name}에 어울리는 음료 베이스를 찾으세요!`;
      el.className = 'hud-objective';
    } else if (!inventory.flavor) {
      el.textContent = `${inventory.base.name}에 어울리는 맛 재료를 찾으세요!`;
      el.className = 'hud-objective';
    } else {
      el.textContent = '탈출 가능! 원하는 토핑을 더 챙기거나 반짝이는 AI CAFE로 이동하세요!';
      el.className = 'hud-objective ready';
    }
  }

  function updateInventoryPanel() {
    const maxToppings = 3;

    // 카운터 업데이트
    document.getElementById('inv-count-base').textContent = `${inventory.base ? 1 : 0} / 1`;
    document.getElementById('inv-count-flavor').textContent = `${inventory.flavor ? 1 : 0} / 1`;
    document.getElementById('inv-count-topping').textContent =
      inventory.toppings.length >= maxToppings
        ? `${inventory.toppings.length} / ${maxToppings} (완료)`
        : `${inventory.toppings.length} / ${maxToppings}`;
    document.getElementById('inv-count-ice').textContent = `${inventory.ice ? 1 : 0} / 1`;

    // 슬롯 렌더링
    renderSlotList('inv-slot-base', inventory.base ? [inventory.base] : [], '베이스를 찾아보세요');
    renderSlotList('inv-slot-flavor', inventory.flavor ? [inventory.flavor] : [], '맛 재료를 찾아보세요');
    renderSlotList('inv-slot-topping', inventory.toppings, '선택 사항 (최대 3종)');
    renderSlotList('inv-slot-ice', inventory.ice ? [inventory.ice] : [], '선택 사항 (별도)');

    // 컵 하단 미니 상태
    const statusEl = document.getElementById('hud-cup-status');
    if (statusEl) {
      if (!inventory.base && !inventory.flavor) {
        statusEl.textContent = '빈 컵 (재료 대기 중)';
      } else if (inventory.base && inventory.flavor) {
        statusEl.textContent = `${inventory.base.name} + ${inventory.flavor.shortName || inventory.flavor.name}`;
      } else if (inventory.base) {
        statusEl.textContent = `${inventory.base.name} 담김`;
      } else {
        statusEl.textContent = `${inventory.flavor.shortName || inventory.flavor.name} 담김`;
      }
    }
  }

  function renderSlotList(containerId, items, emptyText) {
    const container = document.getElementById(containerId);
    if (!container) return;
    if (!items || items.length === 0) {
      container.innerHTML = `<div class="inv-empty">${emptyText}</div>`;
      return;
    }
    container.innerHTML = items
      .map((item) => {
        const iconUrl = AICafe.Sprites.getIngredientDataUrl(item, 2);
        return `
          <div class="inv-chip">
            <img src="${iconUrl}" class="pixel-img inv-chip-icon" alt="${item.name}">
            <span class="inv-chip-name">${item.name}</span>
          </div>
        `;
      })
      .join('');
  }

  // =========================================================================
  // 2D 픽셀 아트 미로 캔버스 렌더링 (게임 화면 & 메인 배경 공용)
  // =========================================================================
  function renderMazeToContext(ctx, canvas, targetMaze, isInteractive) {
    if (!targetMaze) return;
    const cols = targetMaze.cols;
    const rows = targetMaze.rows;

    const rawSize = Math.floor(Math.min(canvas.width / cols, canvas.height / rows));
    const ts = Math.max(20, rawSize - (rawSize % 2));
    const ox = Math.floor((canvas.width - ts * cols) / 2);
    const oy = Math.floor((canvas.height - ts * rows) / 2);

    if (isInteractive) {
      tileRenderSize = ts;
      offsetX = ox;
      offsetY = oy;
    }

    ctx.imageSmoothingEnabled = false;
    // 외곽 배경을 모래색으로 자연스럽게 채움
    ctx.fillStyle = '#E8D166';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const waterFrame = Math.floor(animTime * 2) % 2 === 0 ? 'water_0' : 'water_1';
    const sprites = AICafe.Sprites.cache;

    // 1. 기본 지형 타일 (모래, 돌길, 연못, 풀밭, 절벽)
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const px = ox + x * ts;
        const py = oy + y * ts;

        if (targetMaze.grid[y][x] === AICafe.Maze.CELL.PATH) {
          const pk = targetMaze.pathVariant[y][x] === 0 ? 'path_0' : 'path_1';
          ctx.drawImage(sprites.terrain[pk], px, py, ts, ts);
        } else {
          const tType = targetMaze.terrainType[y][x];
          if (tType === 'water') {
            ctx.drawImage(sprites.terrain[waterFrame], px, py, ts, ts);
            // 연못 가장자리 모래 해안선 픽셀 테두리
            ctx.fillStyle = '#C9AF4C';
            const edge = Math.max(2, Math.floor(ts / 10));
            if (y === 0 || targetMaze.terrainType[y - 1][x] !== 'water') {
              ctx.fillRect(px, py, ts, edge);
            }
            if (y === rows - 1 || targetMaze.terrainType[y + 1][x] !== 'water') {
              ctx.fillRect(px, py + ts - edge, ts, edge);
            }
            if (x === 0 || targetMaze.terrainType[y][x - 1] !== 'water') {
              ctx.fillRect(px, py, edge, ts);
            }
            if (x === cols - 1 || targetMaze.terrainType[y][x + 1] !== 'water') {
              ctx.fillRect(px + ts - edge, py, edge, ts);
            }
          } else if (tType === 'grass') {
            ctx.drawImage(sprites.terrain.grass_edge, px, py, ts, ts);
          } else if (tType === 'cliff') {
            ctx.drawImage(sprites.terrain.cliff_top, px, py, ts, ts);
          } else if (tType === 'barricade_base') {
            const pk = targetMaze.pathVariant[y][x] === 0 ? 'path_0' : 'path_1';
            ctx.drawImage(sprites.terrain[pk], px, py, ts, ts);
          } else {
            const sk = 'sand_' + targetMaze.sandVariant[y][x];
            ctx.drawImage(sprites.terrain[sk], px, py, ts, ts);
          }
        }
      }
    }

    // 2. 자연 장애물 프롭 (나무, 선인장, 바위, 그루터기, 꽃덤불, 버섯, 기둥)
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const propKey = targetMaze.props[y][x];
        if (!propKey) continue;
        const propSpr = sprites.props[propKey];
        if (!propSpr) continue;
        const px = ox + x * ts;
        const py = oy + y * ts;
        // 나무류는 살짝 크게 그려 입체적인 RPG 느낌 연출
        if (propKey === 'tree_big' || propKey === 'tree_pine') {
          const pad = Math.floor(ts * 0.08);
          ctx.drawImage(propSpr, px - pad, py - pad * 1.4, ts + pad * 2, ts + pad * 2);
        } else {
          ctx.drawImage(propSpr, px, py, ts, ts);
        }
      }
    }

    // 3. 시작 지점 표시 (살짝 밝은 바닥 매트) + 감속 진흙 웅덩이 장애물
    const startPx = ox + targetMaze.start.x * ts;
    const startPy = oy + targetMaze.start.y * ts;
    ctx.fillStyle = 'rgba(255, 240, 150, 0.28)';
    ctx.fillRect(startPx + 3, startPy + 3, ts - 6, ts - 6);

    if (Array.isArray(targetMaze.puddles) && sprites.props.puddle) {
      for (const p of targetMaze.puddles) {
        const px = ox + p.x * ts;
        const py = oy + p.y * ts;
        ctx.drawImage(sprites.props.puddle, px, py, ts, ts);
      }
    }

    // 3.5 랜덤 순간이동 구멍(워프 홀) 렌더링
    if (Array.isArray(targetMaze.portals) && sprites.props.portal_0 && sprites.props.portal_1) {
      for (const p of targetMaze.portals) {
        const pSpr = Math.floor(animTime * 4.5 + p.phase) % 2 === 0 ? sprites.props.portal_0 : sprites.props.portal_1;
        const px = ox + p.x * ts;
        const py = oy + p.y * ts;
        // 은은한 보라빛 오라
        const pulse = 0.25 + Math.sin(animTime * 5 + p.phase) * 0.12;
        ctx.fillStyle = `rgba(186, 104, 255, ${pulse.toFixed(2)})`;
        ctx.fillRect(px + 2, py + 2, ts - 4, ts - 4);
        ctx.drawImage(pSpr, px, py, ts, ts);
      }
    }

    // 3.6 부스터 아이템(스피드샷 / +5초 시계 / 방어막) 렌더링
    if (Array.isArray(targetMaze.boosters)) {
      for (const b of targetMaze.boosters) {
        if (b.collected) continue;
        const bSpr = sprites.props[b.spriteKey];
        if (!bSpr) continue;
        const cx = ox + (b.x + 0.5) * ts;
        const cy = oy + (b.y + 0.5) * ts;
        const bob = Math.sin(animTime * 5 + b.bobPhase) * (ts * 0.08);
        const auraR = ts * 0.4;
        ctx.fillStyle =
          b.type === 'speed'
            ? 'rgba(255, 224, 70, 0.45)'
            : b.type === 'time'
              ? 'rgba(105, 225, 130, 0.45)'
              : 'rgba(105, 220, 255, 0.48)';
        ctx.fillRect(Math.round(cx - auraR), Math.round(cy - auraR + bob), Math.round(auraR * 2), Math.round(auraR * 2));
        const dSize = Math.round(ts * 0.86);
        ctx.drawImage(bSpr, Math.round(cx - dSize / 2), Math.round(cy - dSize / 2 + bob), dSize, dSize);
      }
    }

    // 4. 출구 카페 건물 (작은 카페 건물 - 1.35배 스케일로 위쪽으로 지붕이 멋지게 솟아오름)
    const exitReady = isInteractive ? !!(inventory.base && inventory.flavor) : true;
    const cafeSpr = exitReady ? sprites.cafe.open : sprites.cafe.locked;
    const cafeW = Math.round(ts * 1.34);
    const cafeH = Math.round(ts * 1.34);
    const cafeX = ox + targetMaze.exit.x * ts - Math.round((cafeW - ts) / 2);
    const cafeY = oy + targetMaze.exit.y * ts - Math.round(cafeH - ts * 0.96);

    // 출구 바닥 하이라이트 오라
    if (exitReady) {
      const pulse = 0.35 + Math.sin(animTime * 6) * 0.22;
      ctx.fillStyle = `rgba(255, 232, 95, ${pulse.toFixed(2)})`;
      ctx.fillRect(ox + targetMaze.exit.x * ts - 2, oy + targetMaze.exit.y * ts - 2, ts + 4, ts + 4);
    }
    ctx.drawImage(cafeSpr, cafeX, cafeY, cafeW, cafeH);

    // 5. 미로 위 음료 재료 아이템들
    for (const item of targetMaze.items) {
      if (item.collected) continue;

      let disabled = false;
      if (isInteractive) {
        disabled = !AICafe.Data.evaluatePickup(config, inventory, item.ingredient).ok;
      }

      const cx = ox + (item.x + 0.5) * ts;
      const cy = oy + (item.y + 0.5) * ts;
      const bob = disabled ? 0 : Math.sin(animTime * 4 + item.bobPhase) * (ts * 0.06);

      // 활성 아이템 뒤 반짝이는 원형 픽셀 오라
      if (!disabled) {
        const glowColor =
          item.ingredient.category === 'base'
            ? 'rgba(110, 215, 255, 0.42)'
            : item.ingredient.category === 'flavor'
              ? 'rgba(255, 195, 70, 0.48)'
              : item.ingredient.category === 'ice'
                ? 'rgba(170, 240, 255, 0.42)'
                : 'rgba(255, 255, 230, 0.36)';
        const glowR = ts * 0.38;
        ctx.fillStyle = glowColor;
        ctx.fillRect(Math.round(cx - glowR), Math.round(cy - glowR + bob), Math.round(glowR * 2), Math.round(glowR * 2));
      }

      const spr = AICafe.Sprites.getIngredientSprite(item.ingredient, disabled);
      const drawSize = Math.round(ts * 0.84);
      ctx.drawImage(
        spr,
        Math.round(cx - drawSize / 2),
        Math.round(cy - drawSize / 2 + bob),
        drawSize,
        drawSize
      );

      // 비활성화 아이템에 작은 잠금 X 표시
      if (disabled && isInteractive) {
        ctx.strokeStyle = 'rgba(220, 45, 55, 0.85)';
        ctx.lineWidth = 2;
        const xr = Math.max(4, Math.floor(ts * 0.16));
        ctx.beginPath();
        ctx.moveTo(cx - xr, cy - xr);
        ctx.lineTo(cx + xr, cy + xr);
        ctx.moveTo(cx + xr, cy - xr);
        ctx.lineTo(cx - xr, cy + xr);
        ctx.stroke();
      }
    }

    // 5.5 순찰 커피 슬라임(움직이는 장애물) 렌더링
    if (Array.isArray(targetMaze.slimes) && sprites.props.slime_0 && sprites.props.slime_1) {
      for (const s of targetMaze.slimes) {
        const sFrame = Math.floor(animTime * 4 + s.animPhase) % 2 === 0 ? sprites.props.slime_0 : sprites.props.slime_1;
        const sSize = Math.round(ts * 0.9);
        const sx = Math.round(ox + s.x * ts - sSize / 2);
        const sy = Math.round(oy + s.y * ts - sSize * 0.56);
        ctx.drawImage(sFrame, sx, sy, sSize, sSize);
      }
    }

    // 6. 플레이어 캐릭터 (앞치마 바리스타 + 4방향 걷기 애니메이션 + 피격 깜박임)
    if (isInteractive) {
      const blinkHide = player.invulnTimer > 0 && Math.floor(player.invulnTimer * 14) % 2 === 0;
      if (!blinkHide) {
        const frames = sprites.player[player.dir] || sprites.player.down;
        let frameIdx = 0;
        if (player.moving) {
          const seq = [1, 0, 2, 0];
          frameIdx = seq[Math.floor(player.walkTime) % seq.length];
        }
        const pSpr = frames[frameIdx];
        const pSize = Math.round(ts * 0.96);
        const px = Math.round(ox + player.x * ts - pSize / 2);
        const py = Math.round(oy + player.y * ts - pSize * 0.56);

        // 방어막 활성 시 하늘빛 픽셀 보호막 오라
        if (player.shieldTimer > 0) {
          ctx.strokeStyle = Math.floor(animTime * 10) % 2 === 0 ? '#8CE8FF' : '#FFFFFF';
          ctx.lineWidth = 2;
          ctx.strokeRect(px - 2, py - 2, pSize + 4, pSize + 4);
        }

        ctx.drawImage(pSpr, px, py, pSize, pSize);
      }
    }

    // 7. 아이템 이름표 (항상 또렷하게 맨 위 레이어에 표시)
    if (isInteractive && config.showItemLabels !== false) {
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const fontSize = Math.max(10, Math.min(12, Math.floor(ts * 0.28)));
      ctx.font = `bold ${fontSize}px "Malgun Gothic", "Apple SD Gothic Neo", sans-serif`;

      for (const item of targetMaze.items) {
        if (item.collected) continue;
        const disabled = !AICafe.Data.evaluatePickup(config, inventory, item.ingredient).ok;
        const label = item.ingredient.shortName || item.ingredient.name;
        const cx = ox + (item.x + 0.5) * ts;
        const ly = oy + (item.y + 0.96) * ts;

        const tw = ctx.measureText(label).width;
        const padX = 4;
        const boxW = tw + padX * 2;
        const boxH = fontSize + 4;

        ctx.fillStyle = disabled ? 'rgba(42, 38, 36, 0.58)' : 'rgba(30, 22, 16, 0.84)';
        ctx.fillRect(Math.round(cx - boxW / 2), Math.round(ly - boxH / 2), Math.round(boxW), Math.round(boxH));

        ctx.strokeStyle = disabled
          ? 'rgba(130, 120, 115, 0.5)'
          : item.ingredient.category === 'base'
            ? '#6AD2FF'
            : item.ingredient.category === 'flavor'
              ? '#FFD15C'
              : item.ingredient.category === 'ice'
                ? '#A6F0FF'
                : '#F5E8C8';
        ctx.lineWidth = 1;
        ctx.strokeRect(
          Math.round(cx - boxW / 2) + 0.5,
          Math.round(ly - boxH / 2) + 0.5,
          Math.round(boxW) - 1,
          Math.round(boxH) - 1
        );

        ctx.fillStyle = disabled ? '#B6B0AC' : '#FFFDF5';
        ctx.fillText(label, Math.round(cx), Math.round(ly) + 0.5);
      }

      // 부스터 및 워프 구멍 미니 라벨
      const drawMicroTag = (tx, ty, text, borderColor, bgColor) => {
        const cx = ox + (tx + 0.5) * ts;
        const ly = oy + (ty + 0.96) * ts;
        const tw = ctx.measureText(text).width;
        const boxW = tw + 8;
        const boxH = fontSize + 4;
        ctx.fillStyle = bgColor;
        ctx.fillRect(Math.round(cx - boxW / 2), Math.round(ly - boxH / 2), Math.round(boxW), Math.round(boxH));
        ctx.strokeStyle = borderColor;
        ctx.lineWidth = 1;
        ctx.strokeRect(Math.round(cx - boxW / 2) + 0.5, Math.round(ly - boxH / 2) + 0.5, Math.round(boxW) - 1, Math.round(boxH) - 1);
        ctx.fillStyle = '#FFFFFF';
        ctx.fillText(text, Math.round(cx), Math.round(ly) + 0.5);
      };

      (targetMaze.boosters || []).forEach((b) => {
        if (b.collected) return;
        const tagText = b.type === 'speed' ? '스피드UP' : b.type === 'time' ? '+5초' : '방어막';
        drawMicroTag(b.x, b.y, tagText, b.color, 'rgba(20, 42, 32, 0.88)');
      });

      (targetMaze.portals || []).forEach((p) => {
        drawMicroTag(p.x, p.y, '워프', '#D28CFF', 'rgba(46, 18, 74, 0.88)');
      });
    }

    // 8. 출구 배지 + 바운스 화살표 (출구 위치를 한눈에 파악!)
    if (isInteractive) {
      const ecx = ox + (targetMaze.exit.x + 0.5) * ts;
      const bounce = Math.sin(animTime * 6.5) * 4;
      const tagY = Math.max(16, cafeY - 12 + (exitReady ? bounce : 0));

      const tagText = exitReady ? '출구 OPEN!' : 'AI CAFE (출구)';
      ctx.font = 'bold 11px "Malgun Gothic", "Apple SD Gothic Neo", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const tw = ctx.measureText(tagText).width + 12;

      ctx.fillStyle = exitReady ? '#D92646' : 'rgba(36, 28, 22, 0.88)';
      ctx.fillRect(Math.round(ecx - tw / 2), Math.round(tagY - 9), Math.round(tw), 18);
      ctx.strokeStyle = exitReady ? '#FFE875' : '#C9B38C';
      ctx.lineWidth = 2;
      ctx.strokeRect(Math.round(ecx - tw / 2), Math.round(tagY - 9), Math.round(tw), 18);

      ctx.fillStyle = '#FFFFFF';
      ctx.fillText(tagText, Math.round(ecx), Math.round(tagY));

      if (exitReady && sprites.ui.arrow_down) {
        const arrSize = Math.max(16, Math.round(ts * 0.48));
        ctx.drawImage(
          sprites.ui.arrow_down,
          Math.round(ecx - arrSize / 2),
          Math.round(tagY - arrSize - 9),
          arrSize,
          arrSize
        );
      }
    }

    // 9. 파티클 및 플로팅 획득 텍스트
    if (isInteractive) {
      for (const p of particles) {
        const px = ox + p.x * ts;
        const py = oy + p.y * ts;
        ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
        ctx.fillStyle = p.color;
        ctx.fillRect(Math.round(px - p.size / 2), Math.round(py - p.size / 2), p.size, p.size);
      }
      ctx.globalAlpha = 1;

      ctx.textAlign = 'center';
      ctx.font = 'bold 13px "Malgun Gothic", sans-serif';
      for (const ft of floatingTexts) {
        const fx = ox + ft.x * ts;
        const fy = oy + ft.y * ts;
        ctx.globalAlpha = Math.max(0, ft.life / ft.maxLife);
        ctx.fillStyle = '#1F1814';
        ctx.fillText(ft.text, Math.round(fx) + 1, Math.round(fy) + 1);
        ctx.fillStyle = ft.color;
        ctx.fillText(ft.text, Math.round(fx), Math.round(fy));
      }
      ctx.globalAlpha = 1;
    }
  }

  function renderGame() {
    renderMazeToContext(mazeCtx, mazeCanvas, maze, true);
  }

  function renderMainBackground() {
    renderMazeToContext(bgCtx, bgCanvas, demoMaze, false);
  }

  // =========================================================================
  // 게임 종료 및 결과 화면 처리
  // =========================================================================
  async function finishGame(isSuccess) {
    if (roundFinished) return;
    roundFinished = true;
    clearKeys();
    AICafe.Audio.stopBgm();

    resultCupRenderer.snapToInventory(inventory);

    const statusBadge = document.getElementById('result-status-badge');
    const titleEl = document.getElementById('result-heading');
    const orderNumEl = document.getElementById('result-order-number');
    const drinkNameEl = document.getElementById('result-drink-name');
    const drinkDescEl = document.getElementById('result-drink-desc');
    const aiBadgeEl = document.getElementById('result-ai-source');
    const successBody = document.getElementById('result-success-body');
    const failBody = document.getElementById('result-fail-body');

    showScreen(STATE.RESULT);

    if (!isSuccess) {
      AICafe.Audio.playFail();
      statusBadge.textContent = 'TIME OVER';
      statusBadge.className = 'result-badge fail';
      titleEl.textContent = '아쉬워요! 제한 시간 안에 탈출하지 못했어요';
      orderNumEl.textContent = '미완성';
      drinkNameEl.textContent = '레시피 완성 실패';
      drinkDescEl.textContent = '베이스와 맛 재료를 먼저 모은 뒤, 불빛이 켜진 AI CAFE로 탈출해 보세요!';
      aiBadgeEl.textContent = '';
      successBody.classList.add('hidden');
      failBody.classList.remove('hidden');
      renderFailSummary();
      return;
    }

    // 성공 연출!
    AICafe.Audio.playVictory();
    launchConfetti();

    const orderNumber = AICafe.Data.nextOrderNumber();
    statusBadge.textContent = 'MISSION CLEAR!';
    statusBadge.className = 'result-badge success';
    titleEl.textContent = '탈출 성공! 나만의 AI 카페 음료가 완성되었어요!';
    orderNumEl.textContent = `주문번호 ${orderNumber}`;
    successBody.classList.remove('hidden');
    failBody.classList.add('hidden');

    // 공식 제조 레시피 빌드 (획득한 재료만 100% 반영)
    const recipe = AICafe.AI.buildOfficialRecipe(inventory);
    renderCollectedBreakdown(recipe);

    // 알레르기 정보
    const allCollected = [];
    if (inventory.base) allCollected.push(inventory.base);
    if (inventory.flavor) allCollected.push(inventory.flavor);
    inventory.toppings.forEach((t) => allCollected.push(t));
    if (inventory.ice) allCollected.push(inventory.ice);

    const allergens = AICafe.Data.collectAllergens(allCollected);
    const allergenBox = document.getElementById('result-allergens');
    if (allergens.length > 0) {
      allergenBox.innerHTML = `<span class="allergen-label">알레르기 유발 성분:</span> ${allergens
        .map((a) => `<span class="allergen-tag">${a}</span>`)
        .join('')}`;
      allergenBox.classList.remove('safe');
    } else {
      allergenBox.innerHTML = `<span class="allergen-label">알레르기 유발 성분:</span> <span class="allergen-safe">표시 대상 알레르기 성분 없음</span>`;
      allergenBox.classList.add('safe');
    }

    // AI 음료 이름 생성 (오프라인 즉시 또는 API 응답 대기)
    drinkNameEl.textContent = 'AI가 특별한 음료 이름을 짓는 중...';
    drinkDescEl.textContent = '';
    aiBadgeEl.textContent = '';

    const identity = await AICafe.AI.generateDrinkIdentity(config, inventory);
    drinkNameEl.textContent = identity.name;
    drinkDescEl.textContent = identity.description;
    aiBadgeEl.textContent = identity.source === 'api' ? 'AI API 작명' : 'AI 레시피 작명';

    // 주문 내역 저장 (관리자 화면에서 실시간 확인 가능)
    const nowStr = new Date().toLocaleTimeString('ko-KR', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });

    AICafe.Data.addOrder({
      orderNumber,
      timestamp: nowStr,
      drinkName: identity.name,
      description: identity.description,
      ingredients: recipe.ingredientLines.map((l) => ({
        category: l.category,
        name: l.name,
        amount: l.amount,
      })),
      allergens,
      served: false,
    });
  }

  function renderCollectedBreakdown(recipe) {
    const ingListEl = document.getElementById('result-ingredients-list');
    const stepsEl = document.getElementById('result-recipe-steps');

    ingListEl.innerHTML = recipe.ingredientLines
      .map((line) => {
        const iconUrl = AICafe.Sprites.getIngredientDataUrl(line.ingredient, 2);
        return `
          <div class="result-ing-row">
            <img src="${iconUrl}" class="pixel-img" alt="${line.name}">
            <span class="result-ing-cat">${line.category}</span>
            <strong class="result-ing-name">${line.name}</strong>
            <span class="result-ing-amt">${line.amount}</span>
          </div>
        `;
      })
      .join('');

    stepsEl.innerHTML = recipe.steps
      .map((step, i) => `<li><span class="step-num">${i + 1}</span><span>${step}</span></li>`)
      .join('');
  }

  function renderFailSummary() {
    const box = document.getElementById('fail-collected-summary');
    const items = [];
    if (inventory.base) items.push(inventory.base);
    if (inventory.flavor) items.push(inventory.flavor);
    inventory.toppings.forEach((t) => items.push(t));
    if (inventory.ice) items.push(inventory.ice);

    if (items.length === 0) {
      box.innerHTML = '<p class="muted-text">획득한 재료가 없어요. 방향키 또는 WASD로 빠르게 돌길을 탐험해 보세요!</p>';
      return;
    }

    box.innerHTML = `
      <div class="fail-ing-title">이번에 모은 재료 (${items.length}개)</div>
      <div class="fail-ing-chips">
        ${items
          .map(
            (i) =>
              `<span class="inv-chip"><img src="${AICafe.Sprites.getIngredientDataUrl(i, 2)}" class="pixel-img inv-chip-icon" alt="">${i.name}</span>`
          )
          .join('')}
      </div>
    `;
  }

  // =========================================================================
  // 성공 축하 색종이(컨페티) 애니메이션
  // =========================================================================
  function launchConfetti() {
    const colors = ['#FF4D6D', '#FFD166', '#06D6A0', '#4CC9F0', '#FF9F1C', '#FFFFFF', '#C77DFF'];
    confettiPieces = [];
    for (let i = 0; i < 110; i++) {
      confettiPieces.push({
        x: Math.random() * confettiCanvas.width,
        y: -20 - Math.random() * 240,
        vx: (Math.random() - 0.5) * 140,
        vy: 110 + Math.random() * 190,
        w: 6 + Math.floor(Math.random() * 6),
        h: 6 + Math.floor(Math.random() * 6),
        color: colors[i % colors.length],
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 8,
      });
    }
  }

  function updateAndRenderConfetti(dt) {
    if (!confettiCtx) return;
    confettiCtx.clearRect(0, 0, confettiCanvas.width, confettiCanvas.height);
    if (confettiPieces.length === 0) return;

    for (let i = confettiPieces.length - 1; i >= 0; i--) {
      const c = confettiPieces[i];
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      c.rot += c.vrot * dt;

      confettiCtx.save();
      confettiCtx.translate(Math.round(c.x), Math.round(c.y));
      confettiCtx.rotate(c.rot);
      confettiCtx.fillStyle = c.color;
      confettiCtx.fillRect(-c.w / 2, -c.h / 2, c.w, c.h);
      confettiCtx.restore();

      if (c.y > confettiCanvas.height + 24) {
        c.y = -12;
        c.x = Math.random() * confettiCanvas.width;
      }
    }
  }

  // 테스트/디버깅 및 외부 접근용 API
  AICafe.Game = {
    init,
    startNewGame,
    returnToMain,
    finishGame,
    getState: () => ({
      currentState,
      config,
      maze,
      player: Object.assign({}, player),
      inventory,
      timeRemaining,
    }),
  };

  document.addEventListener('DOMContentLoaded', init);
})(window);
