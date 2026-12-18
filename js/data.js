/**
 * AI CAFE – 레시피 대모험
 * 게임 기본 데이터, 재료 정의, 음료 조합 규칙, 관리자 설정 및 로컬 스토리지 관리
 */
(function (global) {
  'use strict';

  const AICafe = (global.AICafe = global.AICafe || {});

  const STORAGE_KEYS = {
    CONFIG: 'aicafe_config_v1',
    ORDERS: 'aicafe_orders_v1',
    ORDER_SEQ: 'aicafe_order_seq_v1',
    AUDIO: 'aicafe_audio_v1',
  };

  /**
   * 기본 등장 재료 15종 (목록 외 추가 없음)
   */
  const DEFAULT_INGREDIENTS = [
    // ================= 음료 베이스 (2종) =================
    {
      id: 'milk',
      name: '우유',
      shortName: '우유',
      category: 'base',
      spriteKey: 'milk',
      color: '#FFFDF5',
      liquidColor: '#FAF4E4',
      liquidHighlight: '#FFFFFF',
      carbonated: false,
      recipeAmount: '180ml',
      recipeUnitStep: '우유 180ml를 컵에 천천히 붓습니다.',
      allergens: ['우유'],
      enabled: true,
      spawnCount: 1,
      spawnChance: 100,
      isDefault: true,
    },
    {
      id: 'sparkling_water',
      name: '탄산수',
      shortName: '탄산수',
      category: 'base',
      spriteKey: 'sparkling_water',
      color: '#B8ECFF',
      liquidColor: '#D6F5FF',
      liquidHighlight: '#F2FCFF',
      carbonated: true,
      recipeAmount: '180ml',
      recipeUnitStep: '차가운 탄산수 180ml를 기포가 살아 있도록 조심스레 붓습니다.',
      allergens: [],
      enabled: true,
      spawnCount: 1,
      spawnChance: 100,
      isDefault: true,
    },

    // ================= 맛 재료 (4종) =================
    {
      id: 'hot_choco',
      name: '핫초코 분말',
      shortName: '핫초코',
      category: 'flavor',
      spriteKey: 'hot_choco',
      color: '#6B3A24',
      drinkColorMilk: '#6F4028',
      drinkHighlightMilk: '#9C6242',
      drinkColorSparkling: '#5B3320',
      drinkHighlightSparkling: '#835036',
      recipeAmount: '30g (2스푼)',
      recipeUnitStep: '핫초코 분말 30g을 소량의 따뜻한 물에 잘 녹여 베이스와 고르게 섞습니다.',
      allergens: ['우유', '대두'],
      enabled: true,
      spawnCount: 1,
      spawnChance: 100,
      isDefault: true,
    },
    {
      id: 'passionfruit',
      name: '패션후르츠청',
      shortName: '패션후르츠',
      category: 'flavor',
      spriteKey: 'passionfruit',
      color: '#F59B1A',
      drinkColorMilk: '#F8C46C',
      drinkHighlightMilk: '#FFE1A3',
      drinkColorSparkling: '#F5A623',
      drinkHighlightSparkling: '#FFD466',
      hasSeeds: true,
      recipeAmount: '45ml (3펌프)',
      recipeUnitStep: '패션후르츠청 45ml를 바닥에 깔고 베이스와 부드럽게 저어 줍니다.',
      allergens: [],
      enabled: true,
      spawnCount: 1,
      spawnChance: 100,
      isDefault: true,
    },
    {
      id: 'green_grape',
      name: '청포도 베이스',
      shortName: '청포도',
      category: 'flavor',
      spriteKey: 'green_grape',
      color: '#6BC947',
      drinkColorMilk: '#B9E697',
      drinkHighlightMilk: '#DAF5C1',
      drinkColorSparkling: '#6BD449',
      drinkHighlightSparkling: '#A9F07E',
      recipeAmount: '45ml (3펌프)',
      recipeUnitStep: '청포도 베이스 45ml를 넣고 에메랄드빛이 고르게 퍼지도록 섞습니다.',
      allergens: [],
      enabled: true,
      spawnCount: 1,
      spawnChance: 100,
      isDefault: true,
    },
    {
      id: 'strawberry',
      name: '딸기청',
      shortName: '딸기청',
      category: 'flavor',
      spriteKey: 'strawberry',
      color: '#E83B5A',
      drinkColorMilk: '#F79BB1',
      drinkHighlightMilk: '#FFC4D3',
      drinkColorSparkling: '#EB4B69',
      drinkHighlightSparkling: '#FF8AA1',
      hasPulp: true,
      recipeAmount: '50g (2스푼)',
      recipeUnitStep: '딸기청 50g을 컵에 넣고 과육이 어우러지도록 베이스와 잘 섞습니다.',
      allergens: [],
      enabled: true,
      spawnCount: 1,
      spawnChance: 100,
      isDefault: true,
    },

    // ================= 토핑 및 추가 재료 (9종: 토핑 8종 + 얼음 1종) =================
    {
      id: 'lychee_pearl',
      name: '리치 팝핑펄',
      shortName: '리치펄',
      category: 'topping',
      spriteKey: 'lychee_pearl',
      color: '#FCE7F0',
      cupLayer: 'bottom',
      recipeAmount: '25g (1스쿱)',
      recipeUnitStep: '리치 팝핑펄 25g을 전용 스쿱으로 떠서 컵 아래쪽에 담아 줍니다.',
      allergens: [],
      enabled: true,
      spawnCount: 1,
      spawnChance: 100,
      isDefault: true,
    },
    {
      id: 'oreo_crumble',
      name: '오레오 분쇄 쿠키',
      shortName: '오레오쿠키',
      category: 'topping',
      spriteKey: 'oreo_crumble',
      color: '#2F2A2A',
      cupLayer: 'top',
      recipeAmount: '15g (1큰술)',
      recipeUnitStep: '오레오 분쇄 쿠키 15g을 음료 상단에 골고루 뿌려 마무리합니다.',
      allergens: ['밀', '대두'],
      enabled: true,
      spawnCount: 1,
      spawnChance: 100,
      isDefault: true,
    },
    {
      id: 'choco_rollypoly',
      name: '초코 롤리폴리',
      shortName: '롤리폴리',
      category: 'topping',
      spriteKey: 'choco_rollypoly',
      color: '#8B4A27',
      cupLayer: 'stick',
      recipeAmount: '2개',
      recipeUnitStep: '초코 롤리폴리 2개를 컵 위쪽에 사선으로 예쁘게 꽂아 장식합니다.',
      allergens: ['밀', '우유', '대두', '계란'],
      enabled: true,
      spawnCount: 1,
      spawnChance: 100,
      isDefault: true,
    },
    {
      id: 'freeze_dried_fruit',
      name: '동결건조 혼합과일(딸기, 사과, 망고, 복숭아)',
      shortName: '건조과일',
      category: 'topping',
      spriteKey: 'freeze_dried_fruit',
      color: '#FF7060',
      cupLayer: 'top',
      recipeAmount: '10g (1작은스쿱)',
      recipeUnitStep: '동결건조 혼합과일(딸기, 사과, 망고, 복숭아) 10g을 상단에 바삭하게 올려 줍니다.',
      allergens: ['복숭아'],
      enabled: true,
      spawnCount: 1,
      spawnChance: 100,
      isDefault: true,
    },
    {
      id: 'coconut_jelly',
      name: '코코넛 젤리',
      shortName: '코코넛젤리',
      category: 'topping',
      spriteKey: 'coconut_jelly',
      color: '#F4F7FA',
      cupLayer: 'bottom',
      recipeAmount: '30g (1스쿱)',
      recipeUnitStep: '코코넛 젤리 30g의 시럽을 가볍게 빼고 컵에 담아 줍니다.',
      allergens: [],
      enabled: true,
      spawnCount: 1,
      spawnChance: 100,
      isDefault: true,
    },
    {
      id: 'gummy_worm',
      name: '왕꿈틀이 젤리',
      shortName: '왕꿈틀이',
      category: 'topping',
      spriteKey: 'gummy_worm',
      color: '#FF6B2B',
      cupLayer: 'rim',
      recipeAmount: '1개',
      recipeUnitStep: '왕꿈틀이 젤리 1개를 음료 상단 또는 컵 가장자리에 포인트로 올려 줍니다.',
      allergens: ['돼지고기'],
      enabled: true,
      spawnCount: 1,
      spawnChance: 100,
      isDefault: true,
    },
    {
      id: 'whipped_cream',
      name: '휘핑크림',
      shortName: '휘핑크림',
      category: 'topping',
      spriteKey: 'whipped_cream',
      color: '#FFFDF9',
      cupLayer: 'cream',
      recipeAmount: '30g (2바퀴)',
      recipeUnitStep: '휘핑크림 30g을 컵 위에 소용돌이 모양으로 풍성하게 올려 줍니다.',
      allergens: ['우유'],
      enabled: true,
      spawnCount: 1,
      spawnChance: 100,
      isDefault: true,
    },
    {
      id: 'funny_mouth_candy',
      name: '퍼니 마우스 캔디',
      shortName: '퍼니캔디',
      category: 'topping',
      spriteKey: 'funny_mouth_candy',
      color: '#FF4F8B',
      cupLayer: 'top',
      recipeAmount: '2개',
      recipeUnitStep: '퍼니 마우스 캔디 2개를 음료 위쪽에 귀엽게 토핑합니다.',
      allergens: [],
      enabled: true,
      spawnCount: 1,
      spawnChance: 100,
      isDefault: true,
    },
    {
      id: 'ice',
      name: '얼음',
      shortName: '얼음',
      category: 'ice',
      spriteKey: 'ice',
      color: '#9BE4FF',
      cupLayer: 'ice',
      recipeAmount: '8조각 (약 100g)',
      recipeUnitStep: '얼음 8조각을 컵의 60% 정도 채워 시원하게 준비합니다.',
      allergens: [],
      enabled: true,
      spawnCount: 1,
      spawnChance: 100,
      isDefault: true,
    },
  ];

  const ALL_TOPPING_IDS = DEFAULT_INGREDIENTS
    .filter((item) => item.category === 'topping')
    .map((item) => item.id);

  /**
   * 기본 음료 조합 규칙
   * - 우유: 핫초코 분말, 딸기청
   * - 탄산수: 패션후르츠청, 청포도 베이스, 딸기청
   */
  const DEFAULT_PAIRINGS = {
    milk: {
      flavors: ['hot_choco', 'strawberry'],
      toppings: [...ALL_TOPPING_IDS],
    },
    sparkling_water: {
      flavors: ['passionfruit', 'green_grape', 'strawberry'],
      toppings: [...ALL_TOPPING_IDS],
    },
  };

  /**
   * 난이도별 미로 크기 프리셋 (16:9 가로 비율 최적화, 홀수 그리드)
   */
  const MAZE_PRESETS = {
    easy: {
      label: '쉬움 (19 × 11)',
      cols: 19,
      rows: 11,
      loopFactor: 0.44,
      playerSpeed: 5.2,
      puddleCount: 3,
      barricadeCount: 2,
      slimeCount: 1,
      slimeSpeed: 2.0,
      boosterCount: 2,
      portalCount: 3,
    },
    normal: {
      label: '보통 (23 × 13)',
      cols: 23,
      rows: 13,
      loopFactor: 0.42,
      playerSpeed: 5.4,
      puddleCount: 5,
      barricadeCount: 4,
      slimeCount: 2,
      slimeSpeed: 2.45,
      boosterCount: 3,
      portalCount: 4,
    },
    hard: {
      label: '어려움 (27 × 15)',
      cols: 27,
      rows: 15,
      loopFactor: 0.38,
      playerSpeed: 5.6,
      puddleCount: 7,
      barricadeCount: 6,
      slimeCount: 3,
      slimeSpeed: 2.85,
      boosterCount: 3,
      portalCount: 4,
    },
  };

  function createDefaultConfig() {
    return {
      timeLimit: 45,
      difficulty: 'normal',
      maxBases: 1,
      maxFlavors: 1,
      maxToppings: 3,
      enableHazards: true,
      enableBoosters: true,
      showItemLabels: true,
      ingredients: JSON.parse(JSON.stringify(DEFAULT_INGREDIENTS)),
      pairings: JSON.parse(JSON.stringify(DEFAULT_PAIRINGS)),
      ai: {
        enabled: false,
        provider: 'gemini', // 'gemini' | 'openai'
        apiKey: '',
        model: 'gemini-2.0-flash',
        endpoint: '',
      },
    };
  }

  function deepClone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  /**
   * 설정 로드 및 마이그레이션
   */
  function loadConfig() {
    const defaults = createDefaultConfig();
    try {
      const raw = global.localStorage.getItem(STORAGE_KEYS.CONFIG);
      if (!raw) return defaults;
      const saved = JSON.parse(raw);
      const merged = {
        ...defaults,
        ...saved,
        ai: { ...defaults.ai, ...(saved.ai || {}) },
      };
      if (!Array.isArray(merged.ingredients) || merged.ingredients.length === 0) {
        merged.ingredients = defaults.ingredients;
      }
      if (!merged.pairings || typeof merged.pairings !== 'object') {
        merged.pairings = defaults.pairings;
      }
      if (!MAZE_PRESETS[merged.difficulty]) {
        merged.difficulty = 'normal';
      }
      // 음료 1잔당 토핑 최대 3개 엄격 제한
      merged.maxToppings = 3;
      if (merged.enableHazards === undefined) {
        merged.enableHazards = true;
      }
      if (merged.enableBoosters === undefined) {
        merged.enableBoosters = true;
      }
      merged.timeLimit = Math.max(10, Math.min(300, Number(merged.timeLimit) || 45));
      return merged;
    } catch (err) {
      console.warn('설정 로드 실패, 기본값 사용:', err);
      return defaults;
    }
  }

  function saveConfig(config) {
    try {
      global.localStorage.setItem(STORAGE_KEYS.CONFIG, JSON.stringify(config));
    } catch (err) {
      console.warn('설정 저장 실패:', err);
    }
  }

  function resetConfig() {
    const defaults = createDefaultConfig();
    saveConfig(defaults);
    return defaults;
  }

  function loadOrders() {
    try {
      const raw = global.localStorage.getItem(STORAGE_KEYS.ORDERS);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch (err) {
      return [];
    }
  }

  function saveOrders(orders) {
    try {
      global.localStorage.setItem(STORAGE_KEYS.ORDERS, JSON.stringify(orders));
    } catch (err) {
      console.warn('주문 내역 저장 실패:', err);
    }
  }

  function nextOrderNumber() {
    let seq = 1;
    try {
      const raw = global.localStorage.getItem(STORAGE_KEYS.ORDER_SEQ);
      seq = raw ? parseInt(raw, 10) + 1 : 1;
      if (isNaN(seq) || seq < 1) seq = 1;
      global.localStorage.setItem(STORAGE_KEYS.ORDER_SEQ, String(seq));
    } catch (err) {
      seq = Math.floor(Math.random() * 900) + 100;
    }
    return '#' + String(seq).padStart(3, '0');
  }

  function addOrder(orderRecord) {
    const orders = loadOrders();
    orders.unshift(orderRecord);
    if (orders.length > 300) {
      orders.length = 300;
    }
    saveOrders(orders);
    return orders;
  }

  function toggleOrderCompleted(orderNumber) {
    const orders = loadOrders();
    const target = orders.find((o) => o.orderNumber === orderNumber);
    if (target) {
      target.served = !target.served;
      saveOrders(orders);
    }
    return orders;
  }

  function clearOrders() {
    try {
      global.localStorage.removeItem(STORAGE_KEYS.ORDERS);
      global.localStorage.removeItem(STORAGE_KEYS.ORDER_SEQ);
    } catch (err) {
      console.warn('주문 초기화 실패:', err);
    }
  }

  function loadAudioSettings() {
    try {
      const raw = global.localStorage.getItem(STORAGE_KEYS.AUDIO);
      if (!raw) return { bgm: true, sfx: true };
      const parsed = JSON.parse(raw);
      return {
        bgm: parsed.bgm !== false,
        sfx: parsed.sfx !== false,
      };
    } catch (err) {
      return { bgm: true, sfx: true };
    }
  }

  function saveAudioSettings(settings) {
    try {
      global.localStorage.setItem(STORAGE_KEYS.AUDIO, JSON.stringify(settings));
    } catch (err) {
      // ignore
    }
  }

  /**
   * 조합 규칙 판별 헬퍼
   */
  function isFlavorAllowedForBase(config, baseId, flavorId) {
    const rule = config.pairings && config.pairings[baseId];
    if (!rule || !Array.isArray(rule.flavors)) return false;
    return rule.flavors.includes(flavorId);
  }

  function isToppingAllowedForBase(config, baseId, toppingId) {
    const rule = config.pairings && config.pairings[baseId];
    if (!rule || !Array.isArray(rule.toppings)) return true;
    return rule.toppings.includes(toppingId);
  }

  /**
   * 현재 인벤토리 상태에서 특정 재료 획득 가능 여부 판단
   * @returns {{ ok: boolean, reason?: string }}
   */
  function evaluatePickup(config, inventory, ingredient) {
    if (!ingredient) return { ok: false, reason: '알 수 없는 재료입니다.' };

    // 1. 중복 재료 체크
    if (inventory.collectedIds.has(ingredient.id)) {
      return { ok: false, reason: '이미 획득한 재료예요!' };
    }

    // 2. 카테고리별 규칙
    if (ingredient.category === 'base') {
      if (inventory.base) {
        return { ok: false, reason: '음료 베이스는 1종류만 선택할 수 있어요!' };
      }
      // 만약 맛 재료를 먼저 먹었다면, 그 맛 재료와 어울리는 베이스만 허용
      if (inventory.flavor && !isFlavorAllowedForBase(config, ingredient.id, inventory.flavor.id)) {
        return {
          ok: false,
          reason: `${inventory.flavor.shortName || inventory.flavor.name}와(과) 어울리지 않는 베이스예요!`,
        };
      }
      // 이미 먹은 토핑이 있을 경우, 해당 베이스와 어울리지 않는 토핑이 포함됐는지 체크
      if (inventory.toppings.length > 0) {
        const badTopping = inventory.toppings.find(
          (t) => !isToppingAllowedForBase(config, ingredient.id, t.id)
        );
        if (badTopping) {
          return {
            ok: false,
            reason: `선택한 토핑(${badTopping.shortName || badTopping.name})과 맞지 않는 베이스예요!`,
          };
        }
      }
      return { ok: true };
    }

    if (ingredient.category === 'flavor') {
      if (inventory.flavor) {
        return { ok: false, reason: '맛 재료는 1종류만 선택할 수 있어요!' };
      }
      if (inventory.base && !isFlavorAllowedForBase(config, inventory.base.id, ingredient.id)) {
        return {
          ok: false,
          reason: `${inventory.base.name}에는 어울리지 않는 맛 재료예요!`,
        };
      }
      return { ok: true };
    }

    if (ingredient.category === 'topping') {
      const maxToppings = 3;
      if (inventory.toppings.length >= maxToppings) {
        return { ok: false, reason: `토핑은 음료 1잔당 최대 ${maxToppings}개까지 담을 수 있어요!` };
      }
      if (inventory.base && !isToppingAllowedForBase(config, inventory.base.id, ingredient.id)) {
        return {
          ok: false,
          reason: `${inventory.base.name}에는 넣을 수 없는 토핑이에요!`,
        };
      }
      return { ok: true };
    }

    if (ingredient.category === 'ice') {
      if (inventory.ice) {
        return { ok: false, reason: '얼음은 이미 담겨 있어요!' };
      }
      return { ok: true };
    }

    return { ok: true };
  }

  function getCategoryLabel(category) {
    switch (category) {
      case 'base':
        return '음료 베이스';
      case 'flavor':
        return '맛 재료';
      case 'topping':
        return '토핑';
      case 'ice':
        return '추가(얼음)';
      default:
        return '기타';
    }
  }

  function collectAllergens(collectedIngredients) {
    const set = new Set();
    collectedIngredients.forEach((item) => {
      if (item && Array.isArray(item.allergens)) {
        item.allergens.forEach((a) => {
          const clean = String(a).trim();
          if (clean) set.add(clean);
        });
      }
    });
    return Array.from(set);
  }

  AICafe.Data = {
    STORAGE_KEYS,
    DEFAULT_INGREDIENTS,
    DEFAULT_PAIRINGS,
    MAZE_PRESETS,
    createDefaultConfig,
    deepClone,
    loadConfig,
    saveConfig,
    resetConfig,
    loadOrders,
    saveOrders,
    nextOrderNumber,
    addOrder,
    toggleOrderCompleted,
    clearOrders,
    loadAudioSettings,
    saveAudioSettings,
    isFlavorAllowedForBase,
    isToppingAllowedForBase,
    evaluatePickup,
    getCategoryLabel,
    collectAllergens,
  };
})(window);
