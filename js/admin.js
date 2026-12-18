/**
 * AI CAFE – 레시피 대모험
 * 관리자 설정 화면 컨트롤러 (모든 10개 관리자 기능 + 외부 AI 연동 + 주문 내역 관리)
 */
(function (global) {
  'use strict';

  const AICafe = (global.AICafe = global.AICafe || {});

  let activeTab = 'general';
  let onConfigChanged = null;

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function init(configChangeCallback) {
    onConfigChanged = configChangeCallback;

    const modal = document.getElementById('modal-admin');
    const closeBtn = document.getElementById('btn-admin-close');
    const tabButtons = modal.querySelectorAll('.admin-tab-btn');

    tabButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        AICafe.Audio.playClick();
        activeTab = btn.dataset.tab;
        tabButtons.forEach((b) => b.classList.toggle('active', b === btn));
        renderActiveTab();
      });
    });

    closeBtn.addEventListener('click', () => {
      AICafe.Audio.playClick();
      close();
    });

    modal.addEventListener('click', (e) => {
      if (e.target === modal) {
        close();
      }
    });
  }

  function open(defaultTab) {
    const modal = document.getElementById('modal-admin');
    if (defaultTab) activeTab = defaultTab;
    modal.querySelectorAll('.admin-tab-btn').forEach((b) => {
      b.classList.toggle('active', b.dataset.tab === activeTab);
    });
    modal.classList.remove('hidden');
    renderActiveTab();
  }

  function close() {
    document.getElementById('modal-admin').classList.add('hidden');
  }

  function showAdminToast(msg) {
    const el = document.getElementById('admin-toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    global.clearTimeout(el._timer);
    el._timer = global.setTimeout(() => {
      el.classList.remove('show');
    }, 2200);
  }

  function commitConfig(config, toastMsg) {
    AICafe.Data.saveConfig(config);
    if (onConfigChanged) onConfigChanged(config);
    if (toastMsg) showAdminToast(toastMsg);
  }

  function renderActiveTab() {
    const container = document.getElementById('admin-tab-content');
    const config = AICafe.Data.loadConfig();

    if (activeTab === 'general') {
      renderGeneralTab(container, config);
    } else if (activeTab === 'ingredients') {
      renderIngredientsTab(container, config);
    } else if (activeTab === 'pairings') {
      renderPairingsTab(container, config);
    } else if (activeTab === 'orders') {
      renderOrdersTab(container);
    }
  }

  // ==================== 1. 기본/AI/초기화 탭 ====================
  function renderGeneralTab(container, config) {
    container.innerHTML = `
      <div class="admin-section">
        <h3>게임 기본 규칙 설정</h3>
        <div class="admin-form-grid">
          <label class="admin-field">
            <span>제한 시간 (초)</span>
            <input type="number" id="adm-time-limit" min="10" max="300" step="5" value="${config.timeLimit}">
            <small>기본값: 45초 (10초~300초)</small>
          </label>
          <label class="admin-field">
            <span>미로 크기 및 난이도</span>
            <select id="adm-difficulty">
              <option value="easy" ${config.difficulty === 'easy' ? 'selected' : ''}>쉬움 (19 × 11 타일, 장애물 적음)</option>
              <option value="normal" ${config.difficulty === 'normal' ? 'selected' : ''}>보통 (23 × 13 타일, 기본 추천)</option>
              <option value="hard" ${config.difficulty === 'hard' ? 'selected' : ''}>어려움 (27 × 15 타일, 장애물 많음)</option>
            </select>
            <small>새 게임 시작 시 바로 반영됩니다.</small>
          </label>
          <label class="admin-field">
            <span>중간 장애물 (바리케이드·진흙·슬라임)</span>
            <select id="adm-enable-hazards">
              <option value="true" ${config.enableHazards !== false ? 'selected' : ''}>켜기 (추천 · 난이도 상승)</option>
              <option value="false" ${config.enableHazards === false ? 'selected' : ''}>끄기 (장애물 없이 탐험)</option>
            </select>
            <small>진흙은 이동 속도 감소, 슬라임 충돌 시 -3초</small>
          </label>
          <label class="admin-field">
            <span>부스터 & 랜덤 순간이동 구멍</span>
            <select id="adm-enable-boosters">
              <option value="true" ${config.enableBoosters !== false ? 'selected' : ''}>켜기 (추천 · 스피드/+5초/방어막/워프)</option>
              <option value="false" ${config.enableBoosters === false ? 'selected' : ''}>끄기</option>
            </select>
            <small>부스터 2~3개 + 랜덤 워프 구멍 3~4개 배치</small>
          </label>
          <label class="admin-field">
            <span>미로 위 재료 이름표 표시</span>
            <select id="adm-show-labels">
              <option value="true" ${config.showItemLabels !== false ? 'selected' : ''}>항상 표시 (추천)</option>
              <option value="false" ${config.showItemLabels === false ? 'selected' : ''}>숨기기</option>
            </select>
            <small>참가자가 재료 이름을 쉽게 확인할 수 있습니다.</small>
          </label>
        </div>
        <div class="admin-actions-row">
          <button id="btn-save-general" class="pixel-btn btn-green">기본 설정 저장</button>
        </div>
      </div>

      <div class="admin-section">
        <h3>AI 음료 작명 API 설정 (선택 사항)</h3>
        <p class="admin-desc">
          외부 AI API를 연결하지 않거나 학교 컴퓨터실 인터넷이 끊겨도, 내장된 오프라인 AI 규칙 엔진이 자동으로 창의적인 음료 이름과 맛 설명을 생성합니다.
          <strong>실제 제조 레시피와 용량은 오직 관리자 설정 기준만 사용됩니다.</strong>
        </p>
        <div class="admin-form-grid">
          <label class="admin-field">
            <span>외부 AI API 사용</span>
            <select id="adm-ai-enabled">
              <option value="false" ${!config.ai.enabled ? 'selected' : ''}>사용 안 함 (오프라인 규칙 엔진 사용)</option>
              <option value="true" ${config.ai.enabled ? 'selected' : ''}>사용 함 (오류 시 자동 오프라인 전환)</option>
            </select>
          </label>
          <label class="admin-field">
            <span>AI 제공자</span>
            <select id="adm-ai-provider">
              <option value="gemini" ${config.ai.provider === 'gemini' ? 'selected' : ''}>Google Gemini API</option>
              <option value="openai" ${config.ai.provider === 'openai' ? 'selected' : ''}>OpenAI 호환 API</option>
            </select>
          </label>
          <label class="admin-field">
            <span>모델명</span>
            <input type="text" id="adm-ai-model" value="${escapeHtml(config.ai.model || 'gemini-2.0-flash')}" placeholder="gemini-2.0-flash 또는 gpt-4o-mini">
          </label>
          <label class="admin-field">
            <span>API 키</span>
            <input type="password" id="adm-ai-key" value="${escapeHtml(config.ai.apiKey || '')}" placeholder="키를 입력하지 않으면 오프라인 모드 동작">
          </label>
        </div>
        <div class="admin-actions-row">
          <button id="btn-save-ai" class="pixel-btn btn-blue">AI 설정 저장</button>
        </div>
      </div>

      <div class="admin-section admin-danger-zone">
        <h3>게임 초기화</h3>
        <p class="admin-desc">축제 부스 운영 전/후 데이터를 깔끔하게 초기화할 수 있습니다.</p>
        <div class="admin-actions-row">
          <button id="btn-reset-orders" class="pixel-btn btn-amber">주문 내역 · 주문 번호 초기화</button>
          <button id="btn-reset-all" class="pixel-btn btn-red">전체 설정 기본값으로 복원</button>
        </div>
      </div>
    `;

    document.getElementById('btn-save-general').addEventListener('click', () => {
      const timeVal = Math.max(10, Math.min(300, parseInt(document.getElementById('adm-time-limit').value, 10) || 45));
      config.timeLimit = timeVal;
      config.difficulty = document.getElementById('adm-difficulty').value;
      config.enableHazards = document.getElementById('adm-enable-hazards').value === 'true';
      config.enableBoosters = document.getElementById('adm-enable-boosters').value === 'true';
      config.showItemLabels = document.getElementById('adm-show-labels').value === 'true';
      commitConfig(config, '기본 게임 설정이 저장되었습니다!');
    });

    document.getElementById('btn-save-ai').addEventListener('click', () => {
      config.ai = {
        enabled: document.getElementById('adm-ai-enabled').value === 'true',
        provider: document.getElementById('adm-ai-provider').value,
        model: document.getElementById('adm-ai-model').value.trim() || 'gemini-2.0-flash',
        apiKey: document.getElementById('adm-ai-key').value.trim(),
        endpoint: '',
      };
      commitConfig(config, 'AI 설정이 저장되었습니다!');
    });

    document.getElementById('btn-reset-orders').addEventListener('click', () => {
      if (global.confirm('저장된 모든 주문 내역과 주문 번호(#001부터)를 초기화할까요?')) {
        AICafe.Data.clearOrders();
        showAdminToast('주문 내역과 번호가 초기화되었습니다.');
      }
    });

    document.getElementById('btn-reset-all').addEventListener('click', () => {
      if (global.confirm('모든 재료, 조합 규칙, 제한 시간, 난이도를 처음 기본값으로 되돌릴까요?')) {
        const fresh = AICafe.Data.resetConfig();
        if (onConfigChanged) onConfigChanged(fresh);
        renderActiveTab();
        showAdminToast('모든 관리자 설정이 기본값으로 초기화되었습니다.');
      }
    });
  }

  // ==================== 2. 재료 · 재고 · 용량 · 알레르기 관리 탭 ====================
  function renderIngredientsTab(container, config) {
    const rowsHtml = config.ingredients
      .map((item, idx) => {
        const iconUrl = AICafe.Sprites.getIngredientDataUrl(item, 2);
        const catLabel = AICafe.Data.getCategoryLabel(item.category);
        const allergensStr = (item.allergens || []).join(', ');
        return `
          <tr class="${item.enabled === false ? 'row-disabled' : ''}" data-idx="${idx}">
            <td class="col-icon">
              <img src="${iconUrl}" alt="${escapeHtml(item.name)}" class="pixel-img admin-item-icon">
            </td>
            <td class="col-name">
              <strong>${escapeHtml(item.name)}</strong>
              <span class="cat-badge cat-${item.category}">${catLabel}</span>
            </td>
            <td>
              <label class="toggle-stock">
                <input type="checkbox" class="ing-enabled" ${item.enabled !== false ? 'checked' : ''}>
                <span>${item.enabled !== false ? '재고 있음' : '품절(제외)'}</span>
              </label>
            </td>
            <td>
              <input type="number" class="ing-count small-input" min="0" max="5" value="${item.spawnCount ?? 1}">
            </td>
            <td>
              <input type="number" class="ing-chance small-input" min="0" max="100" step="5" value="${item.spawnChance ?? 100}">%
            </td>
            <td>
              <input type="text" class="ing-amount med-input" value="${escapeHtml(item.recipeAmount || '')}" placeholder="예: 180ml">
            </td>
            <td>
              <input type="text" class="ing-allergens med-input" value="${escapeHtml(allergensStr)}" placeholder="없음">
            </td>
            <td>
              <button class="pixel-btn btn-mini btn-red btn-del-ing" data-id="${escapeHtml(item.id)}" title="재료 삭제">삭제</button>
            </td>
          </tr>
        `;
      })
      .join('');

    container.innerHTML = `
      <div class="admin-section">
        <div class="section-head-row">
          <h3>재료별 재고 · 등장 확률 · 제조 용량 · 알레르기 설정</h3>
          <button id="btn-save-ingredients" class="pixel-btn btn-green">변경 사항 저장</button>
        </div>
        <div class="admin-table-wrap">
          <table class="admin-table">
            <thead>
              <tr>
                <th>아이콘</th>
                <th>재료명 / 분류</th>
                <th>재고 상태</th>
                <th>개수</th>
                <th>확률</th>
                <th>제조 용량</th>
                <th>알레르기 성분</th>
                <th>관리</th>
              </tr>
            </thead>
            <tbody id="adm-ing-tbody">
              ${rowsHtml}
            </tbody>
          </table>
        </div>
      </div>

      <div class="admin-section">
        <h3>새 재료 추가</h3>
        <div class="admin-form-grid add-ing-grid">
          <label class="admin-field">
            <span>재료 이름 *</span>
            <input type="text" id="new-ing-name" placeholder="예: 바닐라 시럽">
          </label>
          <label class="admin-field">
            <span>분류 *</span>
            <select id="new-ing-cat">
              <option value="topping">토핑</option>
              <option value="flavor">맛 재료</option>
              <option value="base">음료 베이스</option>
              <option value="ice">추가(얼음)</option>
            </select>
          </label>
          <label class="admin-field">
            <span>대표 색상</span>
            <input type="color" id="new-ing-color" value="#FF88AA">
          </label>
          <label class="admin-field">
            <span>제조 용량</span>
            <input type="text" id="new-ing-amount" value="20g" placeholder="예: 20ml">
          </label>
          <label class="admin-field">
            <span>알레르기 (쉼표 구분)</span>
            <input type="text" id="new-ing-allergens" placeholder="예: 우유, 대두">
          </label>
          <div class="admin-field align-end">
            <button id="btn-add-ing" class="pixel-btn btn-blue">+ 재료 추가</button>
          </div>
        </div>
      </div>
    `;

    // 재고 체크박스 라벨 즉시 갱신
    container.querySelectorAll('.ing-enabled').forEach((chk) => {
      chk.addEventListener('change', () => {
        const tr = chk.closest('tr');
        tr.classList.toggle('row-disabled', !chk.checked);
        chk.nextElementSibling.textContent = chk.checked ? '재고 있음' : '품절(제외)';
      });
    });

    // 저장 버튼
    document.getElementById('btn-save-ingredients').addEventListener('click', () => {
      const rows = container.querySelectorAll('#adm-ing-tbody tr');
      rows.forEach((tr) => {
        const idx = parseInt(tr.dataset.idx, 10);
        const ing = config.ingredients[idx];
        if (!ing) return;
        ing.enabled = tr.querySelector('.ing-enabled').checked;
        ing.spawnCount = Math.max(0, Math.min(5, parseInt(tr.querySelector('.ing-count').value, 10) || 0));
        ing.spawnChance = Math.max(0, Math.min(100, parseInt(tr.querySelector('.ing-chance').value, 10) || 0));
        ing.recipeAmount = tr.querySelector('.ing-amount').value.trim() || '적당량';
        const alText = tr.querySelector('.ing-allergens').value.trim();
        ing.allergens = alText
          ? alText
              .split(',')
              .map((s) => s.trim())
              .filter(Boolean)
          : [];
      });
      commitConfig(config, '재료 설정이 저장되었습니다!');
    });

    // 삭제 버튼
    container.querySelectorAll('.btn-del-ing').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.id;
        const target = config.ingredients.find((x) => x.id === id);
        if (!target) return;
        if (!global.confirm(`"${target.name}" 재료를 목록에서 삭제할까요?`)) return;

        config.ingredients = config.ingredients.filter((x) => x.id !== id);
        // 조합 규칙에서도 정리
        delete config.pairings[id];
        Object.keys(config.pairings).forEach((baseId) => {
          const rule = config.pairings[baseId];
          if (rule.flavors) rule.flavors = rule.flavors.filter((f) => f !== id);
          if (rule.toppings) rule.toppings = rule.toppings.filter((t) => t !== id);
        });
        commitConfig(config, `"${target.name}" 재료가 삭제되었습니다.`);
        renderActiveTab();
      });
    });

    // 추가 버튼
    document.getElementById('btn-add-ing').addEventListener('click', () => {
      const name = document.getElementById('new-ing-name').value.trim();
      if (!name) {
        showAdminToast('재료 이름을 입력해 주세요!');
        return;
      }
      const category = document.getElementById('new-ing-cat').value;
      const color = document.getElementById('new-ing-color').value || '#FF88AA';
      const recipeAmount = document.getElementById('new-ing-amount').value.trim() || '적당량';
      const alRaw = document.getElementById('new-ing-allergens').value.trim();
      const allergens = alRaw
        ? alRaw
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean)
        : [];

      const id = 'custom_' + Date.now().toString(36);
      const newIng = {
        id,
        name,
        shortName: name.slice(0, 6),
        category,
        spriteKey: id,
        color,
        liquidColor: color,
        drinkColorMilk: color,
        drinkColorSparkling: color,
        cupLayer: 'top',
        recipeAmount,
        allergens,
        enabled: true,
        spawnCount: 1,
        spawnChance: 100,
        isDefault: false,
      };

      config.ingredients.push(newIng);

      // 새 베이스인 경우 조합 규칙 초기화, 새 맛/토핑이면 기존 베이스들에 자동 추가
      if (category === 'base') {
        config.pairings[id] = {
          flavors: config.ingredients.filter((x) => x.category === 'flavor').map((x) => x.id),
          toppings: config.ingredients.filter((x) => x.category === 'topping').map((x) => x.id),
        };
      } else if (category === 'flavor') {
        Object.keys(config.pairings).forEach((bId) => {
          if (!config.pairings[bId].flavors.includes(id)) {
            config.pairings[bId].flavors.push(id);
          }
        });
      } else if (category === 'topping') {
        Object.keys(config.pairings).forEach((bId) => {
          if (!config.pairings[bId].toppings.includes(id)) {
            config.pairings[bId].toppings.push(id);
          }
        });
      }

      commitConfig(config, `"${name}" 재료가 추가되었습니다!`);
      renderActiveTab();
    });
  }

  // ==================== 3. 베이스별 맛/토핑 조합 규칙 탭 ====================
  function renderPairingsTab(container, config) {
    const bases = config.ingredients.filter((i) => i.category === 'base');
    const flavors = config.ingredients.filter((i) => i.category === 'flavor');
    const toppings = config.ingredients.filter((i) => i.category === 'topping');

    if (bases.length === 0) {
      container.innerHTML = `<div class="admin-section"><p>등록된 음료 베이스가 없습니다. 재료 관리 탭에서 베이스를 추가해 주세요.</p></div>`;
      return;
    }

    const cardsHtml = bases
      .map((base) => {
        const rule = config.pairings[base.id] || { flavors: [], toppings: [] };
        const baseIcon = AICafe.Sprites.getIngredientDataUrl(base, 2);

        const flavorChecks = flavors
          .map((f) => {
            const checked = (rule.flavors || []).includes(f.id) ? 'checked' : '';
            return `
              <label class="pair-chip">
                <input type="checkbox" class="pair-flavor" data-base="${escapeHtml(base.id)}" value="${escapeHtml(f.id)}" ${checked}>
                <img src="${AICafe.Sprites.getIngredientDataUrl(f, 2)}" class="pixel-img mini-chip-icon" alt="">
                <span>${escapeHtml(f.name)}</span>
              </label>
            `;
          })
          .join('');

        const toppingChecks = toppings
          .map((t) => {
            const checked = (rule.toppings || []).includes(t.id) ? 'checked' : '';
            return `
              <label class="pair-chip">
                <input type="checkbox" class="pair-topping" data-base="${escapeHtml(base.id)}" value="${escapeHtml(t.id)}" ${checked}>
                <img src="${AICafe.Sprites.getIngredientDataUrl(t, 2)}" class="pixel-img mini-chip-icon" alt="">
                <span>${escapeHtml(t.shortName || t.name)}</span>
              </label>
            `;
          })
          .join('');

        return `
          <div class="pairing-card">
            <div class="pairing-card-head">
              <img src="${baseIcon}" class="pixel-img admin-item-icon" alt="">
              <h4>${escapeHtml(base.name)} 조합 규칙</h4>
            </div>
            <div class="pairing-group">
              <div class="pairing-group-title">허용 맛 재료 (체크 해제 시 해당 베이스 획득 후 비활성화)</div>
              <div class="pair-chip-grid">${flavorChecks}</div>
            </div>
            <div class="pairing-group">
              <div class="pairing-group-title">허용 토핑</div>
              <div class="pair-chip-grid">${toppingChecks}</div>
            </div>
          </div>
        `;
      })
      .join('');

    container.innerHTML = `
      <div class="admin-section">
        <div class="section-head-row">
          <h3>베이스별 허용 맛 재료 · 토핑 조합 수정</h3>
          <button id="btn-save-pairings" class="pixel-btn btn-green">조합 규칙 저장</button>
        </div>
        <div class="pairing-cards-list">${cardsHtml}</div>
      </div>
    `;

    document.getElementById('btn-save-pairings').addEventListener('click', () => {
      bases.forEach((base) => {
        const allowedFlavors = Array.from(
          container.querySelectorAll(`.pair-flavor[data-base="${base.id}"]:checked`)
        ).map((el) => el.value);

        const allowedToppings = Array.from(
          container.querySelectorAll(`.pair-topping[data-base="${base.id}"]:checked`)
        ).map((el) => el.value);

        config.pairings[base.id] = {
          flavors: allowedFlavors,
          toppings: allowedToppings,
        };
      });
      commitConfig(config, '음료 조합 규칙이 저장되었습니다!');
    });
  }

  // ==================== 4. 주문 내역 및 실제 제조 확인 탭 ====================
  function renderOrdersTab(container) {
    const orders = AICafe.Data.loadOrders();

    const listHtml =
      orders.length === 0
        ? `<div class="empty-orders">아직 완료된 주문 내역이 없습니다. 참가자가 게임을 성공하면 주문이 자동으로 기록됩니다.</div>`
        : orders
            .map((o) => {
              const allergensText =
                o.allergens && o.allergens.length > 0 ? o.allergens.join(', ') : '해당 없음';
              const ingSummary = (o.ingredients || [])
                .map((i) => `${i.name}(${i.amount})`)
                .join(' · ');
              return `
                <div class="order-card ${o.served ? 'order-served' : ''}">
                  <div class="order-card-top">
                    <span class="order-num">${escapeHtml(o.orderNumber)}</span>
                    <strong class="order-drink-name">${escapeHtml(o.drinkName)}</strong>
                    <span class="order-time">${escapeHtml(o.timestamp)}</span>
                    <button class="pixel-btn btn-mini ${o.served ? 'btn-gray' : 'btn-green'} btn-toggle-serve" data-order="${escapeHtml(o.orderNumber)}">
                      ${o.served ? '제조 완료됨' : '제조 완료 체크'}
                    </button>
                  </div>
                  <div class="order-detail-row">
                    <span><strong>획득 재료/용량:</strong> ${escapeHtml(ingSummary)}</span>
                  </div>
                  <div class="order-detail-row order-allergen-row">
                    <span><strong>알레르기 정보:</strong> ${escapeHtml(allergensText)}</span>
                  </div>
                </div>
              `;
            })
            .join('');

    container.innerHTML = `
      <div class="admin-section">
        <div class="section-head-row">
          <h3>주문 내역 (${orders.length}건)</h3>
          <div class="admin-actions-row">
            <button id="btn-export-csv" class="pixel-btn btn-blue">CSV 내보내기</button>
            <button id="btn-clear-orders-tab" class="pixel-btn btn-red">전체 삭제</button>
          </div>
        </div>
        <div class="orders-list">${listHtml}</div>
      </div>
    `;

    container.querySelectorAll('.btn-toggle-serve').forEach((btn) => {
      btn.addEventListener('click', () => {
        AICafe.Data.toggleOrderCompleted(btn.dataset.order);
        renderActiveTab();
      });
    });

    document.getElementById('btn-clear-orders-tab').addEventListener('click', () => {
      if (global.confirm('주문 내역을 모두 삭제할까요?')) {
        AICafe.Data.clearOrders();
        renderActiveTab();
        showAdminToast('주문 내역이 초기화되었습니다.');
      }
    });

    document.getElementById('btn-export-csv').addEventListener('click', () => {
      if (orders.length === 0) {
        showAdminToast('내보낼 주문 내역이 없습니다.');
        return;
      }
      const header = ['주문번호', '시각', '음료이름', '제조완료', '재료및용량', '알레르기'];
      const lines = [header.join(',')];
      orders.forEach((o) => {
        const ings = (o.ingredients || []).map((i) => `${i.name}(${i.amount})`).join(' / ');
        const al = (o.allergens || []).join(' / ') || '없음';
        const cols = [
          o.orderNumber,
          o.timestamp,
          o.drinkName,
          o.served ? '완료' : '대기',
          ings,
          al,
        ].map((v) => `"${String(v).replace(/"/g, '""')}"`);
        lines.push(cols.join(','));
      });
      const blob = new Blob(['\uFEFF' + lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `AI_CAFE_주문내역_${new Date().toISOString().slice(0, 10)}.csv`;
      a.click();
      URL.revokeObjectURL(url);
      showAdminToast('주문 내역 CSV 파일이 저장되었습니다.');
    });
  }

  AICafe.Admin = {
    init,
    open,
    close,
  };
})(window);
