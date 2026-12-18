/**
 * AI CAFE – 레시피 대모험
 * AI 음료 이름/맛 설명 생성기 (외부 AI API 연동 + 완전 오프라인 규칙 기반 폴백)
 * 및 관리자 기준 공식 제조 레시피 빌더
 */
(function (global) {
  'use strict';

  const AICafe = (global.AICafe = global.AICafe || {});

  /**
   * 대표 시그니처 조합 사전 (프롬프트 예시 포함)
   */
  const SIGNATURE_COMBOS = [
    {
      base: 'milk',
      flavor: 'strawberry',
      mustHaveToppings: ['whipped_cream'],
      exactCount: 1,
      name: '딸기구름 라떼',
      desc: '상큼달콤한 딸기청과 부드러운 우유 위에 폭신한 구름 같은 휘핑크림이 녹아드는 시그니처 라떼예요!',
    },
    {
      base: 'sparkling_water',
      flavor: 'green_grape',
      mustHaveToppings: ['lychee_pearl'],
      exactCount: 1,
      name: '청포도 톡톡 에이드',
      desc: '청량한 청포도 탄산수 속에서 리치 팝핑펄이 입안 가득 톡톡 터지는 상쾌한 에이드예요!',
    },
    {
      base: 'milk',
      flavor: 'hot_choco',
      mustHaveToppings: ['oreo_crumble', 'choco_rollypoly'],
      name: '초코쿠키 폭탄',
      desc: '진한 핫초코 우유에 바삭한 오레오 쿠키와 초코 롤리폴리가 더해진 달콤 바삭 초코 축제 음료예요!',
    },
    {
      base: 'milk',
      flavor: 'hot_choco',
      mustHaveToppings: ['whipped_cream', 'oreo_crumble'],
      name: '쿠키구름 쇼콜라',
      desc: '부드러운 휘핑크림과 진한 초코 우유, 바삭한 오레오 크럼블이 환상적으로 어우러져요!',
    },
    {
      base: 'sparkling_water',
      flavor: 'passionfruit',
      mustHaveToppings: ['coconut_jelly'],
      name: '트로피컬 쫀득 피즈',
      desc: '새콤달콤한 패션후르츠 탄산수에 쫄깃한 코코넛 젤리가 씹히는 남국 감성 스파클링이에요!',
    },
    {
      base: 'sparkling_water',
      flavor: 'strawberry',
      mustHaveToppings: ['freeze_dried_fruit'],
      name: '베리크런치 스파클',
      desc: '톡 쏘는 딸기 탄산수 위에 바삭한 동결건조 과일이 어우러져 상큼함이 두 배로 터져요!',
    },
    {
      base: 'sparkling_water',
      flavor: 'green_grape',
      mustHaveToppings: ['gummy_worm'],
      name: '꿈틀 청포도 모험 에이드',
      desc: '시원한 청포도 에이드 위에서 왕꿈틀이 젤리가 반겨 주는 장난꾸러기 축제 스페셜이에요!',
    },
  ];

  const FLAVOR_KEYWORDS = {
    hot_choco: { prefix: '달콤 진한 초코', core: '초코', taste: '깊고 진한 코코아의 달콤함' },
    passionfruit: { prefix: '상큼 트로피컬', core: '패션후르츠', taste: '새콤달콤하고 이국적인 패션후르츠 향' },
    green_grape: { prefix: '청량 에메랄드', core: '청포도', taste: '싱그럽고 상쾌한 청포도 과즙' },
    strawberry: { prefix: '설렘 가득 딸기', core: '딸기', taste: '과육이 톡톡 씹히는 달콤한 딸기 풍미' },
  };

  const TOPPING_KEYWORDS = {
    lychee_pearl: { tag: '톡톡', texture: '입안에서 톡 터지는 리치 팝핑펄' },
    oreo_crumble: { tag: '쿠키', texture: '바삭고소한 오레오 쿠키 크럼블' },
    choco_rollypoly: { tag: '롤리', texture: '달콤 바삭하게 찍어 먹는 초코 롤리폴리' },
    freeze_dried_fruit: { tag: '과일크런치', texture: '바삭하게 녹아드는 4색 동결건조 과일' },
    coconut_jelly: { tag: '쫀득', texture: '탱글쫄깃하게 씹히는 코코넛 젤리' },
    gummy_worm: { tag: '꿈틀', texture: '말랑말랑 재미있는 왕꿈틀이 젤리' },
    whipped_cream: { tag: '구름', texture: '부드럽고 달콤한 구름 휘핑크림' },
    funny_mouth_candy: { tag: '스마일', texture: '기분 좋아지는 알록달록 퍼니 마우스 캔디' },
  };

  /**
   * 오프라인 규칙 기반 창의적 음료 이름 및 맛 설명 생성
   */
  function generateRuleBasedDrink(inventory) {
    const base = inventory.base;
    const flavor = inventory.flavor;
    const toppings = inventory.toppings || [];
    const hasIce = !!inventory.ice;

    if (!base || !flavor) {
      return {
        name: '미완성 비밀 레시피',
        description: '베이스와 맛 재료를 모두 모으면 특별한 나만의 음료가 완성돼요!',
        source: 'offline',
      };
    }

    const toppingIds = toppings.map((t) => t.id);

    // 1. 시그니처 조합 매칭 검사
    for (const sig of SIGNATURE_COMBOS) {
      if (sig.base !== base.id || sig.flavor !== flavor.id) continue;
      const hasAll = sig.mustHaveToppings.every((id) => toppingIds.includes(id));
      if (!hasAll) continue;
      if (sig.exactCount && toppingIds.length !== sig.exactCount) continue;

      let name = sig.name;
      let desc = sig.desc;
      if (hasIce && !name.includes('아이스')) {
        desc += ' 얼음이 더해져 끝까지 시원하게 즐길 수 있어요!';
      }
      return { name, description: desc, source: 'offline' };
    }

    // 2. 조합형 AI 작명 로직
    const flavorInfo = FLAVOR_KEYWORDS[flavor.id] || {
      prefix: flavor.shortName || flavor.name,
      core: flavor.shortName || flavor.name,
      taste: `${flavor.name} 특유의 매력적인 풍미`,
    };

    const isSparkling = base.id === 'sparkling_water' || base.carbonated;
    const isMilk = base.id === 'milk';

    let suffix = isSparkling ? '에이드' : isMilk ? '라떼' : '드링크';
    if (flavor.id === 'hot_choco' && isMilk) {
      suffix = toppings.length >= 2 ? '폭탄 라떼' : hasIce ? '아이스 초코' : '쇼콜라';
    }

    const toppingTags = toppings
      .map((t) => (TOPPING_KEYWORDS[t.id] ? TOPPING_KEYWORDS[t.id].tag : t.shortName || t.name))
      .slice(0, 2);

    let drinkName = '';
    if (toppingTags.length === 0) {
      const icePrefix = hasIce ? '시원한 ' : '클래식 ';
      drinkName = `${icePrefix}${flavorInfo.core} ${suffix}`;
    } else if (toppingTags.length === 1) {
      const tag = toppingTags[0];
      if (tag === '구름' || tag === '톡톡' || tag === '쫀득') {
        drinkName = `${flavorInfo.core}${tag} ${suffix}`;
      } else {
        drinkName = `${flavorInfo.core} ${tag} ${suffix}`;
      }
    } else {
      const comboTitle = toppingTags.join('·');
      if (toppings.length >= 3) {
        drinkName = `${flavorInfo.core} ${comboTitle} 파티 ${suffix}`;
      } else {
        drinkName = `${flavorInfo.core} ${comboTitle} ${suffix}`;
      }
    }

    // 맛 설명 조합 (획득한 재료만 언급!)
    const baseText = isSparkling
      ? '짜릿하게 톡 쏘는 탄산수'
      : isMilk
        ? '고소하고 부드러운 우유'
        : `깔끔한 ${base.name}`;

    const toppingDescList = toppings.map((t) =>
      TOPPING_KEYWORDS[t.id] ? TOPPING_KEYWORDS[t.id].texture : t.name
    );

    let description = `${baseText}에 ${flavorInfo.taste}이(가) 어우러진 나만의 맞춤 음료예요.`;
    if (toppingDescList.length > 0) {
      description += ` 여기에 ${toppingDescList.join(', ')}까지 더해져 다채로운 식감을 즐길 수 있어요!`;
    }
    if (hasIce) {
      description += ' 시원한 얼음이 상쾌함을 한층 끌어올려 줘요.';
    }

    return {
      name: drinkName,
      description,
      source: 'offline',
    };
  }

  /**
   * 외부 AI API 호출 (관리자 설정에서 활성화 & 키 입력 시)
   * 실패하거나 오프라인일 경우 자동으로 규칙 기반 폴백 반환
   */
  async function generateDrinkIdentity(config, inventory) {
    const fallback = generateRuleBasedDrink(inventory);
    const aiCfg = config && config.ai;
    if (!aiCfg || !aiCfg.enabled || !aiCfg.apiKey || !aiCfg.apiKey.trim()) {
      return fallback;
    }

    // 오프라인 환경 즉시 폴백
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      return fallback;
    }

    const collectedList = [];
    if (inventory.base) collectedList.push(`베이스: ${inventory.base.name}`);
    if (inventory.flavor) collectedList.push(`맛 재료: ${inventory.flavor.name}`);
    if (inventory.toppings && inventory.toppings.length > 0) {
      collectedList.push(`토핑: ${inventory.toppings.map((t) => t.name).join(', ')}`);
    }
    if (inventory.ice) collectedList.push('추가: 얼음');

    const prompt = [
      '당신은 고등학교 축제 AI 카페의 센스 있는 바리스타입니다.',
      '참가자가 미로에서 실제로 획득한 아래 재료만 참고해서, 창의적이고 귀여운 한국어 음료 이름과 한 문장 맛 설명을 만들어 주세요.',
      '절대로 목록에 없는 재료는 언급하지 마세요.',
      `재료 목록: ${collectedList.join(' / ')}`,
      '반드시 JSON 형식으로만 답하세요: {"name": "음료 이름 (15자 이내)", "description": "맛 설명 (65자 이내)"}',
    ].join('\n');

    const controller = new AbortController();
    const timer = global.setTimeout(() => controller.abort(), 4500);

    try {
      let rawText = '';
      const apiKey = aiCfg.apiKey.trim();

      if (aiCfg.provider === 'gemini') {
        const model = (aiCfg.model || 'gemini-2.0-flash').trim();
        const url =
          aiCfg.endpoint && aiCfg.endpoint.trim()
            ? aiCfg.endpoint.trim()
            : `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;

        const res = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: { temperature: 0.85, maxOutputTokens: 160 },
          }),
        });
        if (!res.ok) throw new Error(`Gemini HTTP ${res.status}`);
        const data = await res.json();
        rawText =
          (data.candidates &&
            data.candidates[0] &&
            data.candidates[0].content &&
            data.candidates[0].content.parts &&
            data.candidates[0].content.parts[0] &&
            data.candidates[0].content.parts[0].text) ||
          '';
      } else {
        const model = (aiCfg.model || 'gpt-4o-mini').trim();
        const url =
          aiCfg.endpoint && aiCfg.endpoint.trim()
            ? aiCfg.endpoint.trim()
            : 'https://api.openai.com/v1/chat/completions';

        const res = await fetch(url, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${apiKey}`,
          },
          signal: controller.signal,
          body: JSON.stringify({
            model,
            messages: [
              { role: 'system', content: 'JSON만 출력하세요.' },
              { role: 'user', content: prompt },
            ],
            temperature: 0.85,
            max_tokens: 160,
          }),
        });
        if (!res.ok) throw new Error(`OpenAI HTTP ${res.status}`);
        const data = await res.json();
        rawText =
          (data.choices &&
            data.choices[0] &&
            data.choices[0].message &&
            data.choices[0].message.content) ||
          '';
      }

      global.clearTimeout(timer);

      const jsonMatch = rawText.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const parsed = JSON.parse(jsonMatch[0]);
        if (parsed && parsed.name && parsed.description) {
          return {
            name: String(parsed.name).trim().slice(0, 28),
            description: String(parsed.description).trim().slice(0, 120),
            source: 'api',
          };
        }
      }
    } catch (err) {
      global.clearTimeout(timer);
      console.info('외부 AI API 미연결/오류, 오프라인 규칙 기반 작명 사용:', err.message);
    }

    return fallback;
  }

  /**
   * 실제 카페 부스 제조 레시피 생성
   * - 관리자가 설정한 실제 제조 용량만 사용
   * - 획득하지 않은 재료는 절대로 포함하지 않음!
   */
  function buildOfficialRecipe(inventory) {
    const steps = [];
    const ingredientLines = [];

    const bottomToppings = (inventory.toppings || []).filter((t) => t.cupLayer === 'bottom');
    const creamToppings = (inventory.toppings || []).filter((t) => t.cupLayer === 'cream');
    const upperToppings = (inventory.toppings || []).filter(
      (t) => t.cupLayer !== 'bottom' && t.cupLayer !== 'cream'
    );

    // 1. 얼음 (획득한 경우만)
    if (inventory.ice) {
      const amt = inventory.ice.recipeAmount || '적당량';
      ingredientLines.push({
        category: '추가(얼음)',
        name: inventory.ice.name,
        amount: amt,
        ingredient: inventory.ice,
      });
      steps.push(`깨끗한 컵에 ${inventory.ice.name} ${amt}을(를) 먼저 담습니다.`);
    }

    // 2. 바닥 토핑 (리치 팝핑펄, 코코넛 젤리 등)
    bottomToppings.forEach((t) => {
      const amt = t.recipeAmount || '적당량';
      ingredientLines.push({
        category: '토핑',
        name: t.name,
        amount: amt,
        ingredient: t,
      });
      steps.push(`컵 아래쪽에 ${t.name} ${amt}을(를) 담아 줍니다.`);
    });

    // 3. 맛 재료
    if (inventory.flavor) {
      const amt = inventory.flavor.recipeAmount || '적당량';
      ingredientLines.push({
        category: '맛 재료',
        name: inventory.flavor.name,
        amount: amt,
        ingredient: inventory.flavor,
      });
      if (inventory.flavor.id === 'hot_choco') {
        steps.push(`${inventory.flavor.name} ${amt}을(를) 컵에 넣고 뭉치지 않게 잘 풀어 줍니다.`);
      } else {
        steps.push(`${inventory.flavor.name} ${amt}을(를) 컵에 정확히 계량해 넣습니다.`);
      }
    }

    // 4. 음료 베이스
    if (inventory.base) {
      const amt = inventory.base.recipeAmount || '180ml';
      ingredientLines.push({
        category: '음료 베이스',
        name: inventory.base.name,
        amount: amt,
        ingredient: inventory.base,
      });
      if (inventory.base.carbonated || inventory.base.id === 'sparkling_water') {
        steps.push(`${inventory.base.name} ${amt}을(를) 탄산이 빠지지 않게 천천히 붓고 가볍게 저어 줍니다.`);
      } else {
        steps.push(`${inventory.base.name} ${amt}을(를) 붓고 맛 재료와 고르게 섞어 줍니다.`);
      }
    }

    // 5. 휘핑크림 (획득한 경우만)
    creamToppings.forEach((t) => {
      const amt = t.recipeAmount || '적당량';
      ingredientLines.push({
        category: '토핑',
        name: t.name,
        amount: amt,
        ingredient: t,
      });
      steps.push(`음료 위에 ${t.name} ${amt}을(를) 예쁘게 소용돌이 모양으로 올립니다.`);
    });

    // 6. 상단 장식 토핑 (획득한 경우만)
    upperToppings.forEach((t) => {
      const amt = t.recipeAmount || '적당량';
      ingredientLines.push({
        category: '토핑',
        name: t.name,
        amount: amt,
        ingredient: t,
      });
      steps.push(`마무리로 ${t.name} ${amt}을(를) 음료 상단에 올려 완성합니다.`);
    });

    if (steps.length > 0) {
      steps.push('완성된 음료를 주문 번호와 함께 참가자에게 제공합니다!');
    }

    return {
      ingredientLines,
      steps,
    };
  }

  AICafe.AI = {
    generateRuleBasedDrink,
    generateDrinkIdentity,
    buildOfficialRecipe,
  };
})(window);
