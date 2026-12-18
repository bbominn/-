/**
 * AI CAFE – 레시피 대모험
 * 실시간 픽셀 아트 음료 컵 렌더러 (게임 화면 우측 하단 & 결과 화면 완성 음료 공용)
 * - 획득한 재료만 정확히 표시 (미획득 재료 절대 표시 금지)
 * - 재료 획득 시 컵 안으로 떨어져 담기는 애니메이션, 액체 색상 변화, 탄산 기포, 스파클 연출
 */
(function (global) {
  'use strict';

  const AICafe = (global.AICafe = global.AICafe || {});

  function parseHex(hex) {
    if (!hex || typeof hex !== 'string') return [220, 235, 245];
    let clean = hex.replace('#', '').trim();
    if (clean.length === 3) {
      clean = clean[0] + clean[0] + clean[1] + clean[1] + clean[2] + clean[2];
    }
    const num = parseInt(clean, 16);
    if (isNaN(num)) return [220, 235, 245];
    return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
  }

  function lerpColor(c1, c2, t) {
    const r = Math.round(c1[0] + (c2[0] - c1[0]) * t);
    const g = Math.round(c1[1] + (c2[1] - c1[1]) * t);
    const b = Math.round(c1[2] + (c2[2] - c1[2]) * t);
    return `rgb(${r},${g},${b})`;
  }

  function getTargetLiquidPalette(inventory) {
    const base = inventory.base;
    const flavor = inventory.flavor;

    if (!base && !flavor) {
      return { main: null, highlight: null, level: 0 };
    }

    if (base && !flavor) {
      return {
        main: base.liquidColor || base.color || '#FAF4E4',
        highlight: base.liquidHighlight || '#FFFFFF',
        level: 0.78,
      };
    }

    if (!base && flavor) {
      // 베이스 없이 맛 재료만 먼저 얻은 경우: 바닥에 진한 청/분말 시럽층 표시
      return {
        main: flavor.color || '#E83B5A',
        highlight: flavor.drinkHighlightSparkling || '#FFFFFF',
        level: 0.24,
      };
    }

    // 베이스 + 맛 재료 모두 획득
    const isMilk = base.id === 'milk' || !base.carbonated;
    const main = isMilk
      ? flavor.drinkColorMilk || flavor.color || '#F79BB1'
      : flavor.drinkColorSparkling || flavor.color || '#6BD449';
    const highlight = isMilk
      ? flavor.drinkHighlightMilk || '#FFFFFF'
      : flavor.drinkHighlightSparkling || '#FFFFFF';

    return {
      main,
      highlight,
      level: 0.84,
    };
  }

  class PixelCupRenderer {
    constructor(canvas, options) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.options = Object.assign({ showStrawWhenReady: false }, options);

      // 논리 픽셀 해상도 (48 x 64) -> 정수 배율 확대하여 완벽한 픽셀 아트 유지
      this.lw = 48;
      this.lh = 64;
      this.off = document.createElement('canvas');
      this.off.width = this.lw;
      this.off.height = this.lh;
      this.octx = this.off.getContext('2d');

      this.currentLevel = 0;
      this.currentColor = [235, 245, 250];
      this.slosh = 0;
      this.droppingItems = []; // { ingredient, y, targetY, vy }
      this.sparkles = [];
      this.bubbles = Array.from({ length: 12 }, () => ({
        x: 14 + Math.random() * 20,
        y: 26 + Math.random() * 28,
        speed: 6 + Math.random() * 10,
      }));
      this.time = 0;
    }

    reset() {
      this.currentLevel = 0;
      this.currentColor = [235, 245, 250];
      this.slosh = 0;
      this.droppingItems = [];
      this.sparkles = [];
    }

    snapToInventory(inventory) {
      const target = getTargetLiquidPalette(inventory);
      this.currentLevel = target.level;
      if (target.main) {
        this.currentColor = parseHex(target.main);
      }
      this.slosh = 0;
      this.droppingItems = [];
    }

    triggerDrop(ingredient) {
      this.slosh = 1.0;
      this.droppingItems.push({
        ingredient,
        y: 2,
        targetY: ingredient.category === 'base' || ingredient.category === 'flavor' ? 28 : 20,
        vy: 0,
      });

      for (let i = 0; i < 10; i++) {
        this.sparkles.push({
          x: 24 + (Math.random() - 0.5) * 22,
          y: 22 + (Math.random() - 0.5) * 16,
          vx: (Math.random() - 0.5) * 24,
          vy: -12 - Math.random() * 18,
          life: 0.65 + Math.random() * 0.35,
          color: i % 2 === 0 ? '#FFE66D' : '#FFFFFF',
        });
      }
    }

    update(dt, inventory) {
      this.time += dt;
      const target = getTargetLiquidPalette(inventory);

      // 액체 높이 부드럽게 상승
      this.currentLevel += (target.level - this.currentLevel) * Math.min(1, dt * 5.5);
      if (target.main) {
        const tc = parseHex(target.main);
        const factor = Math.min(1, dt * 4.5);
        this.currentColor[0] += (tc[0] - this.currentColor[0]) * factor;
        this.currentColor[1] += (tc[1] - this.currentColor[1]) * factor;
        this.currentColor[2] += (tc[2] - this.currentColor[2]) * factor;
      }

      // 출렁임 감쇠
      this.slosh = Math.max(0, this.slosh - dt * 1.9);

      // 떨어지는 재료 애니메이션
      for (let i = this.droppingItems.length - 1; i >= 0; i--) {
        const d = this.droppingItems[i];
        d.vy += 120 * dt;
        d.y += d.vy * dt;
        if (d.y >= d.targetY) {
          this.slosh = Math.max(this.slosh, 0.75);
          this.droppingItems.splice(i, 1);
        }
      }

      // 기포 상승
      for (const b of this.bubbles) {
        b.y -= b.speed * dt;
        if (b.y < 24) {
          b.y = 53;
          b.x = 14 + Math.random() * 20;
        }
      }

      // 스파클
      for (let i = this.sparkles.length - 1; i >= 0; i--) {
        const sp = this.sparkles[i];
        sp.x += sp.vx * dt;
        sp.y += sp.vy * dt;
        sp.life -= dt;
        if (sp.life <= 0) this.sparkles.splice(i, 1);
      }
    }

    /**
     * 컵 내부 x 경계 (y = 20..56, 사다리꼴 형태)
     */
    getCupBounds(y) {
      const topY = 21;
      const botY = 56;
      const t = Math.max(0, Math.min(1, (y - topY) / (botY - topY)));
      const left = Math.round(10 + t * 4);
      const right = Math.round(37 - t * 4);
      return { left, right };
    }

    render(inventory) {
      const o = this.octx;
      o.clearRect(0, 0, this.lw, this.lh);

      const hasBase = !!inventory.base;
      const hasFlavor = !!inventory.flavor;
      const toppings = inventory.toppings || [];
      const hasIce = !!inventory.ice;
      const hasCream = toppings.some((t) => t.id === 'whipped_cream');
      const isCarbonated = hasBase && (inventory.base.carbonated || inventory.base.id === 'sparkling_water');

      const px = (x, y, w, h, color) => {
        o.fillStyle = color;
        o.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
      };

      // 바닥 그림자
      px(12, 58, 24, 3, 'rgba(31,24,20,0.22)');
      px(15, 57, 18, 1, 'rgba(31,24,20,0.16)');

      // 완성 화면용 스트로우 (뒤쪽 레이어, 베이스+맛 있을 때만)
      if (this.options.showStrawWhenReady && hasBase && hasFlavor) {
        for (let i = 0; i < 20; i++) {
          const sx = 28 + Math.floor(i * 0.25);
          const sy = 3 + i;
          const stripe = Math.floor(i / 2) % 2 === 0 ? '#FF5978' : '#FFFFFF';
          px(sx - 1, sy, 1, 1, '#1F1814');
          px(sx, sy, 2, 1, stripe);
          px(sx + 2, sy, 1, 1, '#1F1814');
        }
      }

      // 초코 롤리폴리 (획득한 경우만, 컵 뒤쪽-위쪽으로 사선 꽂기)
      if (toppings.some((t) => t.id === 'choco_rollypoly')) {
        for (let i = 0; i < 16; i++) {
          const rx = 18 - Math.floor(i * 0.45);
          const ry = 22 - i;
          const c1 = i % 2 === 0 ? '#5E3219' : '#D4A36A';
          px(rx - 1, ry, 1, 1, '#1F1814');
          px(rx, ry, 2, 1, c1);
          px(rx + 2, ry, 1, 1, '#1F1814');
        }
        // 두 번째 롤리폴리 스틱
        for (let i = 0; i < 14; i++) {
          const rx = 22 - Math.floor(i * 0.35);
          const ry = 22 - i;
          const c1 = i % 2 === 0 ? '#D4A36A' : '#5E3219';
          px(rx - 1, ry, 1, 1, '#1F1814');
          px(rx, ry, 2, 1, c1);
          px(rx + 2, ry, 1, 1, '#1F1814');
        }
      }

      // 컵 뒷벽 (반투명 유리)
      for (let y = 21; y <= 56; y++) {
        const { left, right } = this.getCupBounds(y);
        px(left + 1, y, right - left - 1, 1, 'rgba(230, 246, 255, 0.45)');
      }

      // ================= 액체 레이어 =================
      const maxLiquidHeight = 32; // y=23..55
      const liquidHeight = Math.round(this.currentLevel * maxLiquidHeight);
      const surfaceY = 55 - liquidHeight;

      if (liquidHeight > 0) {
        const mainRgb = `rgb(${Math.round(this.currentColor[0])},${Math.round(this.currentColor[1])},${Math.round(this.currentColor[2])})`;
        const darkRgb = lerpColor(this.currentColor, [35, 22, 18], 0.22);
        const lightRgb = lerpColor(this.currentColor, [255, 255, 255], 0.34);

        for (let y = surfaceY; y <= 55; y++) {
          const { left, right } = this.getCupBounds(y);
          for (let x = left + 1; x < right; x++) {
            const wave = Math.round(Math.sin(x * 0.38 + this.time * 8) * this.slosh * 1.4);
            if (y < surfaceY + wave) continue;
            if (y === surfaceY + wave || y === surfaceY + wave + 1) {
              px(x, y, 1, 1, lightRgb);
            } else if (x >= right - 3) {
              px(x, y, 1, 1, darkRgb);
            } else {
              px(x, y, 1, 1, mainRgb);
            }
          }
        }

        // 패션후르츠청 씨앗 디테일 (획득 시)
        if (hasFlavor && inventory.flavor.id === 'passionfruit') {
          const seeds = [
            [17, 46], [23, 50], [28, 43], [19, 36], [26, 33], [21, 42], [29, 49],
          ];
          seeds.forEach(([sx, sy]) => {
            if (sy >= surfaceY + 2) {
              px(sx, sy, 1, 1, '#2D1A0E');
              px(sx + 1, sy, 1, 1, '#5A341A');
            }
          });
        }

        // 딸기청 과육 디테일 (획득 시)
        if (hasFlavor && inventory.flavor.id === 'strawberry') {
          const pulp = [
            [16, 48], [22, 52], [27, 45], [19, 40], [25, 35], [20, 46],
          ];
          pulp.forEach(([sx, sy]) => {
            if (sy >= surfaceY + 2) {
              px(sx, sy, 2, 2, '#D11F42');
              px(sx, sy, 1, 1, '#FF7A94');
            }
          });
        }

        // 탄산 기포 (탄산수 획득 시)
        if (isCarbonated) {
          for (const b of this.bubbles) {
            const by = Math.round(b.y);
            const bx = Math.round(b.x);
            if (by > surfaceY + 1 && by < 55) {
              const { left, right } = this.getCupBounds(by);
              if (bx > left + 2 && bx < right - 2) {
                px(bx, by, 1, 1, '#FFFFFF');
              }
            }
          }
        }
      }

      // ================= 바닥 토핑 (리치 팝핑펄 / 코코넛 젤리) =================
      if (toppings.some((t) => t.id === 'lychee_pearl')) {
        const pearls = [
          [16, 52], [20, 53], [24, 52], [28, 53], [18, 49], [23, 49], [27, 50],
        ];
        pearls.forEach(([x, y]) => {
          px(x, y, 3, 3, '#F2C6D8');
          px(x + 1, y + 1, 2, 2, '#FFF5F9');
          px(x, y, 1, 1, '#FFFFFF');
        });
      }

      if (toppings.some((t) => t.id === 'coconut_jelly')) {
        const jellies = [
          [16, 47], [21, 51], [26, 47], [19, 44], [25, 51],
        ];
        jellies.forEach(([x, y]) => {
          px(x, y, 4, 3, '#DCEBF2');
          px(x + 1, y, 2, 2, '#FFFFFF');
        });
      }

      // ================= 얼음 (획득 시, 액체 상단/중앙에 동동) =================
      if (hasIce) {
        const bob = Math.round(Math.sin(this.time * 3) * 0.7);
        const iceBaseY = liquidHeight > 10 ? Math.max(24, surfaceY + 1) : 45;
        const cubes = [
          [15, iceBaseY + bob],
          [22, iceBaseY + 2 - bob],
          [28, iceBaseY + bob],
          [19, iceBaseY + 6],
        ];
        cubes.forEach(([ix, iy]) => {
          if (iy <= 51) {
            px(ix, iy, 5, 5, '#59B8E6');
            px(ix + 1, iy + 1, 3, 3, '#B5EEFF');
            px(ix + 1, iy + 1, 2, 1, '#FFFFFF');
          }
        });
      }

      // ================= 휘핑크림 (획득 시, 컵 상단 몽글몽글) =================
      const garnishY = hasCream ? 16 : Math.max(21, surfaceY);
      if (hasCream) {
        // 3단 소용돌이 픽셀 휘핑크림
        px(13, 19, 22, 4, '#E2E9F0');
        px(14, 18, 20, 3, '#FFFFFF');
        px(16, 15, 16, 4, '#EFF4F8');
        px(17, 14, 14, 3, '#FFFFFF');
        px(19, 12, 10, 3, '#FFFFFF');
        px(21, 10, 6, 2, '#FFFFFF');
        px(23, 9, 2, 1, '#FFFFFF');
        // 외곽선 포인트
        px(12, 19, 1, 3, '#1F1814');
        px(35, 19, 1, 3, '#1F1814');
        px(15, 15, 1, 3, '#1F1814');
        px(32, 15, 1, 3, '#1F1814');
        px(18, 12, 1, 3, '#1F1814');
        px(29, 12, 1, 3, '#1F1814');
        px(22, 8, 4, 1, '#1F1814');
      }

      // ================= 상단 토핑들 (획득 시) =================
      // 오레오 분쇄 쿠키
      if (toppings.some((t) => t.id === 'oreo_crumble')) {
        const bits = [
          [16, garnishY + 2], [20, garnishY], [25, garnishY + 1], [29, garnishY + 3],
          [18, garnishY + 4], [23, garnishY + 3], [27, garnishY], [21, garnishY + 5],
        ];
        bits.forEach(([bx, by], idx) => {
          px(bx, by, 2, 2, idx % 3 === 0 ? '#1F1814' : '#3B3434');
          if (idx % 2 === 0) px(bx + 1, by, 1, 1, '#EFEFEF');
        });
      }

      // 동결건조 혼합과일 (딸기/사과/망고/복숭아 4색)
      if (toppings.some((t) => t.id === 'freeze_dried_fruit')) {
        const fruitBits = [
          [16, garnishY + 1, '#E8324F'], // 딸기
          [21, garnishY + 2, '#FFF2A6'], // 사과
          [26, garnishY + 1, '#FF9E1F'], // 망고
          [30, garnishY + 2, '#FFA8BD'], // 복숭아
          [19, garnishY + 4, '#FF9E1F'],
          [24, garnishY + 4, '#E8324F'],
          [28, garnishY + 4, '#FFF2A6'],
        ];
        fruitBits.forEach(([fx, fy, col]) => {
          px(fx, fy, 2, 2, col);
          px(fx, fy, 1, 1, '#FFFFFF');
        });
      }

      // 퍼니 마우스 캔디
      if (toppings.some((t) => t.id === 'funny_mouth_candy')) {
        const mx = 21;
        const my = hasCream ? 13 : Math.max(18, garnishY - 2);
        px(mx, my, 6, 4, '#FF3D7F');
        px(mx + 1, my - 1, 2, 1, '#FF7BA3');
        px(mx + 3, my - 1, 2, 1, '#FF7BA3');
        px(mx + 1, my + 1, 4, 2, '#FFFFFF');
        px(mx - 1, my, 1, 3, '#1F1814');
        px(mx + 6, my, 1, 3, '#1F1814');
      }

      // 왕꿈틀이 젤리 (컵 가장자리에 귀엽게!)
      if (toppings.some((t) => t.id === 'gummy_worm')) {
        const wy = hasCream ? 16 : 19;
        px(30, wy - 2, 3, 2, '#FF6B22');
        px(32, wy, 3, 2, '#FF9C2E');
        px(33, wy + 2, 3, 2, '#69D145');
        px(32, wy + 4, 3, 2, '#44A832');
        px(33, wy + 6, 3, 2, '#8DF060');
        // 눈
        px(31, wy - 2, 1, 1, '#1F1814');
      }

      // 커스텀 추가 토핑 (관리자 추가 재료용)
      const knownToppings = new Set([
        'lychee_pearl',
        'oreo_crumble',
        'choco_rollypoly',
        'freeze_dried_fruit',
        'coconut_jelly',
        'gummy_worm',
        'whipped_cream',
        'funny_mouth_candy',
      ]);
      toppings
        .filter((t) => !knownToppings.has(t.id))
        .forEach((customT, idx) => {
          const cx = 17 + idx * 5;
          const cy = garnishY + 1;
          px(cx, cy, 3, 3, customT.color || '#FF7BA3');
          px(cx, cy, 1, 1, '#FFFFFF');
        });

      // ================= 컵 외곽선 & 유리 하이라이트 =================
      for (let y = 21; y <= 56; y++) {
        const { left, right } = this.getCupBounds(y);
        px(left, y, 1, 1, '#1F1814');
        px(right, y, 1, 1, '#1F1814');
        // 왼쪽 유리 반사광
        if (y > 24 && y < 53) {
          px(left + 2, y, 1, 1, 'rgba(255,255,255,0.58)');
        }
      }
      // 컵 바닥 & 림(입구 테두리)
      px(14, 56, 20, 1, '#1F1814');
      px(9, 20, 30, 2, '#1F1814');
      px(10, 21, 28, 1, '#E6F7FF');

      // 귀여운 미니 AI CAFE 컵 로고 스티커 (중앙)
      px(20, 36, 8, 6, 'rgba(255, 250, 236, 0.88)');
      px(20, 36, 8, 1, '#8C5B36');
      px(20, 41, 8, 1, '#8C5B36');
      px(22, 38, 1, 2, '#5E3219');
      px(23, 38, 1, 1, '#5E3219');
      px(25, 38, 1, 2, '#2A7A42');

      // ================= 떨어지는 재료 스프라이트 =================
      for (const d of this.droppingItems) {
        const spr = AICafe.Sprites.getIngredientSprite(d.ingredient, false);
        o.imageSmoothingEnabled = false;
        o.drawImage(spr, 18, Math.round(d.y), 12, 12);
      }

      // ================= 반짝이 스파클 =================
      for (const sp of this.sparkles) {
        px(sp.x, sp.y, 1, 1, sp.color);
        if (sp.life > 0.35) {
          px(sp.x - 1, sp.y, 1, 1, sp.color);
          px(sp.x + 1, sp.y, 1, 1, sp.color);
          px(sp.x, sp.y - 1, 1, 1, sp.color);
          px(sp.x, sp.y + 1, 1, 1, sp.color);
        }
      }

      // 오프스크린 -> 메인 캔버스 정수 배율 픽셀 복사
      const ctx = this.ctx;
      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
      ctx.drawImage(this.off, 0, 0, this.canvas.width, this.canvas.height);
    }
  }

  AICafe.CupRenderer = PixelCupRenderer;
})(window);
