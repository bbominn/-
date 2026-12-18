/**
 * AI CAFE – 레시피 대모험
 * 다중 경로(Multi-Path) 무작위 2D 레트로 RPG 미로 생성기
 * - 시작 지점에 최소 3방향 이상 열린 갈림길 & 안전 구역 보장 (원치 않는 토핑 강제 획득 방지)
 * - 비병목(우회 가능) 우선 배치로 원하는 재료만 골라 담는 경로 설계 가능
 * - 중간 장애물(돌길 바리케이드, 감속 커피 진흙 웅덩이, 순찰 커피 슬라임) 배치
 * - BFS 연결성 100% 검증
 */
(function (global) {
  'use strict';

  const AICafe = (global.AICafe = global.AICafe || {});

  const CELL = {
    WALL: 0, // 이동 불가 (모래 + 자연 지형 / 바리케이드 장애물)
    PATH: 1, // 이동 가능 (갈색 돌길)
  };

  function shuffle(arr) {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = arr[i];
      arr[i] = arr[j];
      arr[j] = tmp;
    }
    return arr;
  }

  /**
   * BFS 거리 맵 계산 (옵션: 특정 셀 blockedX, blockedY를 임시 차단한 상태로 계산 가능)
   */
  function computeBfsDistances(grid, cols, rows, startX, startY, blockedX, blockedY) {
    const dist = Array.from({ length: rows }, () => Array(cols).fill(-1));
    if (grid[startY][startX] !== CELL.PATH) return dist;
    if (startX === blockedX && startY === blockedY) return dist;

    const queue = [{ x: startX, y: startY }];
    dist[startY][startX] = 0;
    const dirs = [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ];

    let head = 0;
    while (head < queue.length) {
      const cur = queue[head++];
      const d = dist[cur.y][cur.x];
      for (let i = 0; i < 4; i++) {
        const nx = cur.x + dirs[i][0];
        const ny = cur.y + dirs[i][1];
        if (
          nx >= 0 &&
          nx < cols &&
          ny >= 0 &&
          ny < rows &&
          !(nx === blockedX && ny === blockedY) &&
          grid[ny][nx] === CELL.PATH &&
          dist[ny][nx] === -1
        ) {
          dist[ny][nx] = d + 1;
          queue.push({ x: nx, y: ny });
        }
      }
    }
    return dist;
  }

  function countOpenNeighbors(grid, cols, rows, x, y) {
    let n = 0;
    if (x > 0 && grid[y][x - 1] === CELL.PATH) n++;
    if (x < cols - 1 && grid[y][x + 1] === CELL.PATH) n++;
    if (y > 0 && grid[y - 1][x] === CELL.PATH) n++;
    if (y < rows - 1 && grid[y + 1][x] === CELL.PATH) n++;
    return n;
  }

  /**
   * 특정 타일 (cx, cy)를 지나가지 않아도 시작점에서 다른 모든 돌길로 우회 가능한지 판별
   * (true = 우회 가능, false = 반드시 지나가야 하는 병목/다리)
   */
  function isBypassableCell(grid, cols, rows, start, cx, cy, totalPathCount) {
    if (cx === start.x && cy === start.y) return false;
    const distWithout = computeBfsDistances(grid, cols, rows, start.x, start.y, cx, cy);
    let reached = 0;
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        if (distWithout[y][x] >= 0) reached++;
      }
    }
    // 자기 자신 1칸 제외하고 나머지가 모두 연결되어 있으면 완전 우회 가능!
    return reached >= totalPathCount - 1;
  }

  /**
   * 다중 분기(Multi-Path) 스패닝 트리 + 풍부한 루프 개방 + 시작점 3~4방향 교차로 보장
   */
  function buildCarvedGrid(cols, rows, loopFactor, start) {
    const grid = Array.from({ length: rows }, () => Array(cols).fill(CELL.WALL));

    grid[start.y][start.x] = CELL.PATH;
    const stack = [{ x: start.x, y: start.y }];
    const dirs = [
      [2, 0],
      [-2, 0],
      [0, 2],
      [0, -2],
    ];

    while (stack.length > 0) {
      const cur = stack[stack.length - 1];
      const candidates = [];
      for (let i = 0; i < 4; i++) {
        const nx = cur.x + dirs[i][0];
        const ny = cur.y + dirs[i][1];
        if (nx > 0 && nx < cols - 1 && ny > 0 && ny < rows - 1 && grid[ny][nx] === CELL.WALL) {
          candidates.push({ nx, ny, wx: cur.x + dirs[i][0] / 2, wy: cur.y + dirs[i][1] / 2 });
        }
      }
      if (candidates.length > 0) {
        const pick = candidates[Math.floor(Math.random() * candidates.length)];
        grid[pick.wy][pick.wx] = CELL.PATH;
        grid[pick.ny][pick.nx] = CELL.PATH;
        stack.push({ x: pick.nx, y: pick.ny });
      } else {
        stack.pop();
      }
    }

    // 시작 지점에서 최소 3방향(위, 아래, 오른쪽, 가능하면 왼쪽까지) 갈림길을 반드시 개방!
    const startDirs = [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ];
    for (const [dx, dy] of startDirs) {
      const wx = start.x + dx;
      const wy = start.y + dy;
      const nx = start.x + dx * 2;
      const ny = start.y + dy * 2;
      if (nx > 0 && nx < cols - 1 && ny > 0 && ny < rows - 1) {
        grid[wy][wx] = CELL.PATH;
        grid[ny][nx] = CELL.PATH;
      }
    }

    function creates2x2Open(x, y) {
      const checks = [
        [0, 0],
        [-1, 0],
        [0, -1],
        [-1, -1],
      ];
      for (const [dx, dy] of checks) {
        const x0 = x + dx;
        const y0 = y + dy;
        if (x0 < 0 || y0 < 0 || x0 + 1 >= cols || y0 + 1 >= rows) continue;
        let openCount = 0;
        for (let oy = 0; oy <= 1; oy++) {
          for (let ox = 0; ox <= 1; ox++) {
            const cx = x0 + ox;
            const cy = y0 + oy;
            if ((cx === x && cy === y) || grid[cy][cx] === CELL.PATH) {
              openCount++;
            }
          }
        }
        if (openCount === 4) return true;
      }
      return false;
    }

    // 1. 막다른 길 일부를 열어 순환 루프(여러 갈래 우회로) 생성 -> 원치 않는 토핑을 피해 돌아갈 수 있음!
    const wallCandidates = [];
    for (let y = 1; y < rows - 1; y++) {
      for (let x = 1; x < cols - 1; x++) {
        if (grid[y][x] !== CELL.WALL) continue;
        const horiz = grid[y][x - 1] === CELL.PATH && grid[y][x + 1] === CELL.PATH;
        const vert = grid[y - 1][x] === CELL.PATH && grid[y + 1][x] === CELL.PATH;
        if ((horiz && !vert) || (vert && !horiz)) {
          wallCandidates.push({ x, y });
        }
      }
    }

    shuffle(wallCandidates);
    const targetOpen = Math.floor(wallCandidates.length * (loopFactor || 0.42));
    let opened = 0;
    for (const w of wallCandidates) {
      if (opened >= targetOpen) break;
      if (!creates2x2Open(w.x, w.y)) {
        grid[w.y][w.x] = CELL.PATH;
        opened++;
      }
    }

    return grid;
  }

  /**
   * 돌길 중간중간에 차단형 바리케이드 장애물(나무 상자/바위)을 섞어 난이도 상승
   * 단, 시작점 주변/출구 주변은 피하고, 전체 연결성이 100% 유지되는 위치에만 배치!
   */
  function mixMidCorridorBarricades(grid, cols, rows, start, exit, count) {
    const barricades = [];
    if (!count || count <= 0) return barricades;

    let totalPath = 0;
    const candidates = [];
    for (let y = 1; y < rows - 1; y++) {
      for (let x = 1; x < cols - 1; x++) {
        if (grid[y][x] !== CELL.PATH) continue;
        totalPath++;
        // 시작점 안전 구역(맨해튼 거리 <= 3) 및 출구 인접 제외
        if (Math.abs(x - start.x) + Math.abs(y - start.y) <= 3) continue;
        if (Math.abs(x - exit.x) + Math.abs(y - exit.y) <= 2) continue;
        candidates.push({ x, y });
      }
    }

    shuffle(candidates);
    for (const c of candidates) {
      if (barricades.length >= count) break;
      // 다른 바리케이드와 너무 붙지 않게
      if (barricades.some((b) => Math.abs(b.x - c.x) + Math.abs(b.y - c.y) < 3)) continue;

      // 이 칸을 막아도 전체 돌길이 여전히 100% 하나로 연결되는지 BFS 검증!
      if (isBypassableCell(grid, cols, rows, start, c.x, c.y, totalPath)) {
        grid[c.y][c.x] = CELL.WALL;
        totalPath--;
        barricades.push({ x: c.x, y: c.y });
      }
    }
    return barricades;
  }

  /**
   * 비이동 영역(CELL.WALL)에 노란 모래, 연못, 나무, 선인장, 바위, 바리케이드 등 자연 지형 생성
   */
  function decorateTerrain(grid, cols, rows, exit, barricades) {
    const sandVariant = Array.from({ length: rows }, () => Array(cols).fill(0));
    const pathVariant = Array.from({ length: rows }, () => Array(cols).fill(0));
    const terrainType = Array.from({ length: rows }, () => Array(cols).fill('sand'));
    const props = Array.from({ length: rows }, () => Array(cols).fill(null));
    const barricadeSet = new Set((barricades || []).map((b) => `${b.x},${b.y}`));

    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const r = Math.random();
        sandVariant[y][x] = r < 0.52 ? 0 : r < 0.72 ? 1 : r < 0.88 ? 2 : 3;
        pathVariant[y][x] = (x + y) % 2;
      }
    }

    // 중간 바리케이드 위치에는 돌길 바닥 느낌 위에 바리케이드(나무 상자 장애물) 배치
    for (const b of barricades || []) {
      terrainType[b.y][b.x] = 'barricade_base';
      props[b.y][b.x] = 'barricade';
    }

    // 왼쪽 외곽 풀밭 포인트
    for (let y = 0; y < rows; y++) {
      if (grid[y][0] === CELL.WALL && !barricadeSet.has(`0,${y}`) && (y < Math.floor(rows * 0.4) || y > Math.floor(rows * 0.65))) {
        terrainType[y][0] = 'grass';
      }
    }

    // 내부 벽 클러스터 탐색 -> 연못 배치
    const visited = Array.from({ length: rows }, () => Array(cols).fill(false));
    const wallClusters = [];
    for (let y = 1; y < rows - 1; y++) {
      for (let x = 1; x < cols - 1; x++) {
        if (grid[y][x] !== CELL.WALL || visited[y][x] || barricadeSet.has(`${x},${y}`)) continue;
        if (Math.abs(x - exit.x) <= 1 && Math.abs(y - exit.y) <= 1) continue;

        const cluster = [];
        const q = [{ x, y }];
        visited[y][x] = true;
        while (q.length > 0) {
          const cur = q.shift();
          cluster.push(cur);
          const dirs = [
            [1, 0],
            [-1, 0],
            [0, 1],
            [0, -1],
          ];
          for (const [dx, dy] of dirs) {
            const nx = cur.x + dx;
            const ny = cur.y + dy;
            if (
              nx > 0 &&
              nx < cols - 1 &&
              ny > 0 &&
              ny < rows - 1 &&
              grid[ny][nx] === CELL.WALL &&
              !visited[ny][nx] &&
              !barricadeSet.has(`${nx},${ny}`) &&
              !(Math.abs(nx - exit.x) <= 1 && Math.abs(ny - exit.y) <= 1)
            ) {
              visited[ny][nx] = true;
              q.push({ x: nx, y: ny });
            }
          }
        }
        if (cluster.length >= 2) {
          wallClusters.push(cluster);
        }
      }
    }

    wallClusters.sort((a, b) => b.length - a.length);
    let pondsMade = 0;
    for (const cluster of wallClusters) {
      if (pondsMade >= 2) break;
      const subset = cluster.slice(0, Math.min(cluster.length, 5));
      for (const c of subset) {
        terrainType[c.y][c.x] = 'water';
      }
      pondsMade++;
    }

    // 갈색 사암 절벽 포인트
    let cliffCount = 0;
    for (let y = Math.floor(rows * 0.55); y < rows - 1; y++) {
      for (let x = 2; x < Math.floor(cols * 0.45); x++) {
        if (
          grid[y][x] === CELL.WALL &&
          terrainType[y][x] === 'sand' &&
          !barricadeSet.has(`${x},${y}`) &&
          !(Math.abs(x - exit.x) <= 1 && Math.abs(y - exit.y) <= 1) &&
          cliffCount < 3
        ) {
          terrainType[y][x] = 'cliff';
          cliffCount++;
        }
      }
    }

    const propWeights = [
      { key: 'tree_big', w: 28 },
      { key: 'bush_flower', w: 16 },
      { key: 'rock_brown', w: 14 },
      { key: 'cactus', w: 12 },
      { key: 'tree_pine', w: 10 },
      { key: 'rock_gray', w: 9 },
      { key: 'stump', w: 7 },
      { key: 'mushroom', w: 5 },
      { key: 'pillar', w: 4 },
    ];
    const totalW = propWeights.reduce((acc, p) => acc + p.w, 0);

    function pickProp() {
      let r = Math.random() * totalW;
      for (const p of propWeights) {
        r -= p.w;
        if (r <= 0) return p.key;
      }
      return 'tree_big';
    }

    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        if (grid[y][x] !== CELL.WALL) continue;
        if (terrainType[y][x] !== 'sand') continue;
        if (x === exit.x && y === exit.y - 1) continue;

        const isBorder = x === 0 || y === 0 || x === cols - 1 || y === rows - 1;
        const density = isBorder ? 0.74 : 0.68;
        if (Math.random() < density) {
          props[y][x] = isBorder && Math.random() < 0.6 ? 'tree_big' : pickProp();
        }
      }
    }

    return { sandVariant, pathVariant, terrainType, props };
  }

  /**
   * 재료 아이템 배치:
   * 1. 시작점 안전 반경(BFS 거리 >= 4 및 맨해튼 거리 >= 3) 엄수 -> 시작하자마자 원치 않는 토핑 강제 선택 차단!
   * 2. 우회 가능한 타일(비병목/가지 길) 우선 배치 -> 원치 않는 토핑을 피해 다른 길로 지나갈 수 있음!
   * 3. 최소 1개의 유효한 베이스 + 호환 맛 재료 쌍 100% 보장
   */
  function placeIngredients(config, grid, cols, rows, start, exit, distMap) {
    let totalPathCount = 0;
    const walkableCells = [];
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        if (grid[y][x] !== CELL.PATH) continue;
        if (distMap[y][x] >= 0) totalPathCount++;
        if (distMap[y][x] <= 0) continue;
        if (x === start.x && y === start.y) continue;
        if (x === exit.x && y === exit.y) continue;
        if (x === exit.x && y === exit.y - 1) continue; // 카페 지붕/간판 가림 방지
        const manhattanStart = Math.abs(x - start.x) + Math.abs(y - start.y);
        const bypassable = isBypassableCell(grid, cols, rows, start, x, y, totalPathCount);
        const degree = countOpenNeighbors(grid, cols, rows, x, y);
        walkableCells.push({
          x,
          y,
          dist: distMap[y][x],
          manhattanStart,
          bypassable,
          degree,
        });
      }
    }

    // totalPathCount 최종값 기준으로 bypassable 정확히 계산
    for (const c of walkableCells) {
      c.bypassable = isBypassableCell(grid, cols, rows, start, c.x, c.y, totalPathCount);
    }

    const enabledIngredients = (config.ingredients || []).filter((item) => item.enabled !== false);
    const toSpawn = [];

    enabledIngredients.forEach((ing) => {
      const count = Math.max(0, Math.min(5, Number(ing.spawnCount) || 1));
      const chance = Math.max(0, Math.min(100, Number(ing.spawnChance ?? 100)));
      for (let i = 0; i < count; i++) {
        if (Math.random() * 100 <= chance) {
          toSpawn.push(ing);
        }
      }
    });

    const enabledBases = enabledIngredients.filter((i) => i.category === 'base');
    const enabledFlavors = enabledIngredients.filter((i) => i.category === 'flavor');

    const spawnedBases = toSpawn.filter((i) => i.category === 'base');
    if (spawnedBases.length === 0 && enabledBases.length > 0) {
      const pickBase = enabledBases[Math.floor(Math.random() * enabledBases.length)];
      toSpawn.unshift(pickBase);
      spawnedBases.push(pickBase);
    }

    let hasValidPair = false;
    for (const b of spawnedBases) {
      const compat = toSpawn.find(
        (f) => f.category === 'flavor' && AICafe.Data.isFlavorAllowedForBase(config, b.id, f.id)
      );
      if (compat) {
        hasValidPair = true;
        break;
      }
    }

    if (!hasValidPair && enabledBases.length > 0 && enabledFlavors.length > 0) {
      let chosenPair = null;
      for (const b of enabledBases) {
        const compatFlavor = enabledFlavors.find((f) =>
          AICafe.Data.isFlavorAllowedForBase(config, b.id, f.id)
        );
        if (compatFlavor) {
          chosenPair = { b, f: compatFlavor };
          break;
        }
      }
      if (chosenPair) {
        if (!toSpawn.some((x) => x.id === chosenPair.b.id)) toSpawn.unshift(chosenPair.b);
        if (!toSpawn.some((x) => x.id === chosenPair.f.id)) toSpawn.unshift(chosenPair.f);
      }
    }

    const usedKeys = new Set();
    const placedItems = [];

    function pickCell(preferMinDist, preferMaxDist, preferBypassable) {
      const filterPool = (minDist, maxDist, requireBypass, requireSafeStart) =>
        shuffle(
          walkableCells.filter((c) => {
            if (usedKeys.has(`${c.x},${c.y}`)) return false;
            if (requireSafeStart && (c.dist < 4 || c.manhattanStart < 3)) return false;
            if (minDist != null && c.dist < minDist) return false;
            if (maxDist != null && c.dist > maxDist) return false;
            if (requireBypass && !c.bypassable) return false;
            return true;
          })
        );

      const tiers = [
        filterPool(preferMinDist, preferMaxDist, preferBypassable, true),
        filterPool(4, null, preferBypassable, true),
        filterPool(4, null, false, true),
        filterPool(2, null, false, false),
      ];

      for (const pool of tiers) {
        // 다른 재료와 최소 맨해튼 거리 2 이상 떨어진 셀 우선
        for (const cell of pool) {
          const tooClose = placedItems.some(
            (item) => Math.abs(item.x - cell.x) + Math.abs(item.y - cell.y) < 2
          );
          if (!tooClose) return cell;
        }
        if (pool.length > 0) return pool[0];
      }
      return null;
    }

    const priorityOrder = { base: 0, flavor: 1, ice: 2, topping: 3 };
    toSpawn.sort((a, b) => (priorityOrder[a.category] ?? 9) - (priorityOrder[b.category] ?? 9));

    const maxDist = walkableCells.reduce((m, c) => Math.max(m, c.dist), 1);

    toSpawn.forEach((ing, idx) => {
      let cell = null;
      if (ing.category === 'base') {
        cell = pickCell(4, Math.max(7, Math.floor(maxDist * 0.62)), true);
      } else if (ing.category === 'flavor') {
        cell = pickCell(5, maxDist, true);
      } else {
        // 토핑 & 얼음은 반드시 우회 가능한(비병목) 칸 우선 배치!
        cell = pickCell(4, maxDist, true);
      }
      if (!cell) return;
      usedKeys.add(`${cell.x},${cell.y}`);
      placedItems.push({
        uid: `item_${idx}_${ing.id}`,
        ingredientId: ing.id,
        ingredient: ing,
        x: cell.x,
        y: cell.y,
        collected: false,
        bobPhase: Math.random() * Math.PI * 2,
      });
    });

    return placedItems;
  }

  /**
   * 돌길 위 감속 장애물(커피 진흙 웅덩이) 및 순찰 장애물(커피 슬라임) 배치
   */
  function placeHazards(config, preset, grid, cols, rows, start, exit, distMap, items) {
    if (config.enableHazards === false) {
      return { puddles: [], slimes: [] };
    }

    const occupied = new Set([`${start.x},${start.y}`, `${exit.x},${exit.y}`]);
    items.forEach((it) => occupied.add(`${it.x},${it.y}`));

    const candidates = [];
    for (let y = 1; y < rows - 1; y++) {
      for (let x = 1; x < cols - 1; x++) {
        if (grid[y][x] !== CELL.PATH) continue;
        if (distMap[y][x] < 4) continue; // 시작점 안전 반경 유지
        if (occupied.has(`${x},${y}`)) continue;
        if (Math.abs(x - exit.x) + Math.abs(y - exit.y) <= 1) continue;
        candidates.push({ x, y, dist: distMap[y][x] });
      }
    }

    // 1. 감속 진흙 웅덩이 배치
    shuffle(candidates);
    const puddles = [];
    const targetPuddles = preset.puddleCount || 4;
    for (const c of candidates) {
      if (puddles.length >= targetPuddles) break;
      if (puddles.some((p) => Math.abs(p.x - c.x) + Math.abs(p.y - c.y) < 3)) continue;
      puddles.push({ x: c.x, y: c.y });
      occupied.add(`${c.x},${c.y}`);
    }

    // 2. 순찰 커피 슬라임 배치 (시작점에서 충분히 먼 dist >= 7 위치)
    const slimeCandidates = shuffle(
      candidates.filter((c) => !occupied.has(`${c.x},${c.y}`) && c.dist >= 7)
    );
    const slimes = [];
    const targetSlimes = preset.slimeCount || 2;
    const dirs = [
      { dx: 1, dy: 0 },
      { dx: -1, dy: 0 },
      { dx: 0, dy: 1 },
      { dx: 0, dy: -1 },
    ];

    for (const c of slimeCandidates) {
      if (slimes.length >= targetSlimes) break;
      if (slimes.some((s) => Math.abs(s.tileX - c.x) + Math.abs(s.tileY - c.y) < 5)) continue;

      const openDir = dirs.find(
        (d) =>
          c.x + d.dx > 0 &&
          c.x + d.dx < cols - 1 &&
          c.y + d.dy > 0 &&
          c.y + d.dy < rows - 1 &&
          grid[c.y + d.dy][c.x + d.dx] === CELL.PATH
      ) || { dx: 1, dy: 0 };

      slimes.push({
        id: `slime_${slimes.length}`,
        x: c.x + 0.5,
        y: c.y + 0.5,
        tileX: c.x,
        tileY: c.y,
        dx: openDir.dx,
        dy: openDir.dy,
        speed: preset.slimeSpeed || 2.4,
        animPhase: Math.random() * Math.PI * 2,
      });
    }

    return { puddles, slimes };
  }

  /**
   * 부스터 아이템 (2~3개: 스피드샷 / +5초 시계 / 방어막) 및
   * 랜덤 순간이동 구멍 (3~4개: 워프 홀) 배치
   */
  function placeBoostersAndPortals(config, preset, grid, cols, rows, start, exit, distMap, items, puddles) {
    if (config.enableBoosters === false) {
      return { boosters: [], portals: [] };
    }

    const occupied = new Set([`${start.x},${start.y}`, `${exit.x},${exit.y}`, `${exit.x},${exit.y - 1}`]);
    items.forEach((it) => occupied.add(`${it.x},${it.y}`));
    (puddles || []).forEach((p) => occupied.add(`${p.x},${p.y}`));

    const candidates = [];
    for (let y = 1; y < rows - 1; y++) {
      for (let x = 1; x < cols - 1; x++) {
        if (grid[y][x] !== CELL.PATH) continue;
        if (distMap[y][x] < 4) continue; // 시작 안전 구역 유지
        if (occupied.has(`${x},${y}`)) continue;
        if (Math.abs(x - exit.x) + Math.abs(y - exit.y) <= 1) continue;
        candidates.push({ x, y, dist: distMap[y][x] });
      }
    }

    // 1. 부스터 아이템 2~3개 배치 (스피드샷 우선, +5초 시계, 방어막)
    const boosterDefs = [
      { type: 'speed', name: '스피드샷', spriteKey: 'boost_speed', color: '#FFD93D' },
      { type: 'time', name: '+5초 시계', spriteKey: 'boost_time', color: '#69DB7C' },
      { type: 'shield', name: '방어막', spriteKey: 'boost_shield', color: '#66D9FF' },
    ];
    const targetBoosters = Math.max(2, Math.min(3, preset.boosterCount || 3));
    const boosters = [];
    const poolBoost = shuffle([...candidates]);

    for (let i = 0; i < targetBoosters; i++) {
      const def = boosterDefs[i % boosterDefs.length];
      let picked = null;
      for (const c of poolBoost) {
        if (occupied.has(`${c.x},${c.y}`)) continue;
        if (boosters.some((b) => Math.abs(b.x - c.x) + Math.abs(b.y - c.y) < 4)) continue;
        picked = c;
        break;
      }
      if (!picked) {
        picked = poolBoost.find((c) => !occupied.has(`${c.x},${c.y}`));
      }
      if (picked) {
        occupied.add(`${picked.x},${picked.y}`);
        boosters.push({
          uid: `boost_${i}_${def.type}`,
          type: def.type,
          name: def.name,
          spriteKey: def.spriteKey,
          color: def.color,
          x: picked.x,
          y: picked.y,
          collected: false,
          bobPhase: Math.random() * Math.PI * 2,
        });
      }
    }

    // 2. 랜덤 순간이동 구멍 3~4개 배치 (서로 멀리 분산하여 어느 구멍으로 나올지 모르는 재미 극대화!)
    const targetPortals = Math.max(3, Math.min(4, preset.portalCount || 4));
    const portals = [];
    const poolPortal = shuffle(candidates.filter((c) => !occupied.has(`${c.x},${c.y}`)));

    // 미로 4사분면(좌상, 우상, 좌하, 우하)에 고르게 분포하도록 우선 탐색
    const midX = Math.floor(cols / 2);
    const midY = Math.floor(rows / 2);
    const quadrants = shuffle([
      (c) => c.x < midX && c.y <= midY,
      (c) => c.x >= midX && c.y <= midY,
      (c) => c.x < midX && c.y > midY,
      (c) => c.x >= midX && c.y > midY,
    ]);

    for (let i = 0; i < targetPortals; i++) {
      const qFn = quadrants[i % quadrants.length];
      let picked = poolPortal.find(
        (c) =>
          !occupied.has(`${c.x},${c.y}`) &&
          qFn(c) &&
          portals.every((p) => Math.abs(p.x - c.x) + Math.abs(p.y - c.y) >= 5)
      );
      if (!picked) {
        picked = poolPortal.find(
          (c) =>
            !occupied.has(`${c.x},${c.y}`) &&
            portals.every((p) => Math.abs(p.x - c.x) + Math.abs(p.y - c.y) >= 4)
        );
      }
      if (!picked) {
        picked = poolPortal.find((c) => !occupied.has(`${c.x},${c.y}`));
      }
      if (picked) {
        occupied.add(`${picked.x},${picked.y}`);
        portals.push({
          id: `portal_${portals.length}`,
          x: picked.x,
          y: picked.y,
          phase: Math.random() * Math.PI * 2,
        });
      }
    }

    return { boosters, portals };
  }

  /**
   * 미로 전체 생성 + 다중 경로 보장 + 중간 장애물 + 연결성 완전 검증
   */
  function generateMaze(config) {
    const preset = AICafe.Data.MAZE_PRESETS[config.difficulty] || AICafe.Data.MAZE_PRESETS.normal;
    const cols = preset.cols;
    const rows = preset.rows;

    // 시작점: 왼쪽 중앙 교차로 (홀수 좌표) -> 위/아래/오른쪽 최소 3방향 즉시 출발 가능!
    let midRow = Math.floor(rows / 2);
    if (midRow % 2 === 0) midRow = Math.max(1, midRow - 1);
    const start = { x: 3, y: midRow };

    for (let attempt = 0; attempt < 8; attempt++) {
      const grid = buildCarvedGrid(cols, rows, preset.loopFactor, start);

      // 1차 BFS 거리로 출구(오른쪽 끝 부근에서 시작점과 가장 먼 돌길) 선정
      const initialDist = computeBfsDistances(grid, cols, rows, start.x, start.y);

      let bestExit = null;
      let bestScore = -1;
      for (let y = 1; y < rows - 1; y++) {
        for (let x = Math.floor(cols * 0.65); x < cols - 1; x++) {
          if (grid[y][x] === CELL.PATH && initialDist[y][x] > 0) {
            const score = initialDist[y][x] + (x === cols - 2 ? 2.5 : 0) + Math.random() * 1.5;
            if (score > bestScore) {
              bestScore = score;
              bestExit = { x, y };
            }
          }
        }
      }
      if (!bestExit) continue;

      // 중간 바리케이드 장애물 배치 (전체 연결성 유지 검증 포함)
      const barricadeCount = config.enableHazards === false ? 0 : preset.barricadeCount || 3;
      const barricades = mixMidCorridorBarricades(grid, cols, rows, start, bestExit, barricadeCount);

      // 최종 BFS 거리 재계산
      const distMap = computeBfsDistances(grid, cols, rows, start.x, start.y);

      // 재료 아이템 배치 (시작 안전 반경 + 우회 가능 우선)
      const items = placeIngredients(config, grid, cols, rows, start, bestExit, distMap);

      // 중간 감속 진흙 & 순찰 커피 슬라임 배치
      const hazards = placeHazards(config, preset, grid, cols, rows, start, bestExit, distMap, items);

      // 부스터 아이템(2~3개) & 랜덤 순간이동 구멍(3~4개) 배치
      const specials = placeBoostersAndPortals(
        config,
        preset,
        grid,
        cols,
        rows,
        start,
        bestExit,
        distMap,
        items,
        hazards.puddles
      );

      // 최종 연결성 엄격 검증
      const exitReachable = distMap[bestExit.y][bestExit.x] > 0;
      const allItemsReachable = items.every((item) => distMap[item.y][item.x] > 0);
      const startOpenWays = countOpenNeighbors(grid, cols, rows, start.x, start.y);

      if (exitReachable && allItemsReachable && startOpenWays >= 3) {
        const decoration = decorateTerrain(grid, cols, rows, bestExit, barricades);
        return {
          cols,
          rows,
          grid,
          start,
          exit: bestExit,
          items,
          barricades,
          puddles: hazards.puddles,
          slimes: hazards.slimes,
          boosters: specials.boosters,
          portals: specials.portals,
          distMap,
          verified: true,
          ...decoration,
        };
      }
    }

    // 안전 폴백
    const fallbackGrid = buildCarvedGrid(cols, rows, 0.45, start);
    const exit = { x: cols - 2, y: rows - 2 };
    fallbackGrid[exit.y][exit.x] = CELL.PATH;
    const distMap = computeBfsDistances(fallbackGrid, cols, rows, start.x, start.y);
    const items = placeIngredients(config, fallbackGrid, cols, rows, start, exit, distMap);
    const hazards = placeHazards(config, preset, fallbackGrid, cols, rows, start, exit, distMap, items);
    const specials = placeBoostersAndPortals(
      config,
      preset,
      fallbackGrid,
      cols,
      rows,
      start,
      exit,
      distMap,
      items,
      hazards.puddles
    );
    const decoration = decorateTerrain(fallbackGrid, cols, rows, exit, []);
    return {
      cols,
      rows,
      grid: fallbackGrid,
      start,
      exit,
      items,
      barricades: [],
      puddles: hazards.puddles,
      slimes: hazards.slimes,
      boosters: specials.boosters,
      portals: specials.portals,
      distMap,
      verified: distMap[exit.y][exit.x] > 0,
      ...decoration,
    };
  }

  AICafe.Maze = {
    CELL,
    generateMaze,
    computeBfsDistances,
    countOpenNeighbors,
  };
})(window);
