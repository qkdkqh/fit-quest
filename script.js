/* =====================================================
   핏퀘스트 — script.js
   GitHub Pages 배포용 순수 바닐라 JavaScript
   React 앱과 동일한 localStorage 키(fitquest_save_v1) 사용
   ===================================================== */

// ==================== 데이터 ====================

const STORAGE_KEY = 'fitquest_save_v1';

const QUESTS = [
  { id: 'ex_1',     title: '30분 걷기',          exp: 30, category: '운동' },
  { id: 'ex_2',     title: '홈트레이닝 20분',    exp: 35, category: '운동' },
  { id: 'ex_3',     title: '스트레칭 10분',       exp: 15, category: '운동' },
  { id: 'ex_4',     title: '러닝 30분',           exp: 40, category: '운동' },
  { id: 'diet_1',   title: '물 2L 마시기',        exp: 20, category: '식습관' },
  { id: 'diet_2',   title: '건강식 한 끼',         exp: 25, category: '식습관' },
  { id: 'diet_3',   title: '야식 먹지 않기',       exp: 30, category: '식습관' },
  { id: 'diet_4',   title: '단백질 챙기기',        exp: 20, category: '식습관' },
  { id: 'life_1',   title: '밤 12시 전에 자기',    exp: 25, category: '생활습관' },
  { id: 'life_2',   title: '바른 자세 유지',        exp: 15, category: '생활습관' },
  { id: 'life_3',   title: '계단 이용하기',         exp: 10, category: '생활습관' },
  { id: 'life_4',   title: '디지털 디톡스 1시간',  exp: 20, category: '생활습관' },
  { id: 'mental_1', title: '명상 10분',            exp: 25, category: '멘탈케어' },
  { id: 'mental_2', title: '감사일기 쓰기',         exp: 20, category: '멘탈케어' },
  { id: 'mental_3', title: '심호흡 연습',           exp: 10, category: '멘탈케어' },
  { id: 'mental_4', title: '산책하기 30분',         exp: 30, category: '멘탈케어' },
];

const BADGES = [
  { id: 'badge_first',    icon: '🌱', title: '첫 걸음',       description: '첫 미션 완료' },
  { id: 'badge_water',    icon: '💧', title: '수분충전',       description: '물 마시기 5회 완료' },
  { id: 'badge_runner',   icon: '🏃', title: '러너',           description: '러닝 미션 3회 완료' },
  { id: 'badge_streak_3', icon: '🔥', title: '3일 연속',       description: '3일 연속 미션 달성' },
  { id: 'badge_sleep',    icon: '🌙', title: '올빼미 탈출',    description: '12시 전 수면 5회 완료' },
  { id: 'badge_mental',   icon: '🧘', title: '마음챙김',       description: '멘탈케어 미션 5회 완료' },
  { id: 'badge_master',   icon: '⭐', title: '퀘스트 마스터', description: '하루 모든 분야 미션 1개 이상 완료' },
  { id: 'badge_level_5',  icon: '🏆', title: '레벨 5 달성',   description: '레벨 5 도달' },
];

const CATEGORIES = ['운동', '식습관', '생활습관', '멘탈케어'];

// 카테고리 메타데이터 (이모지, 색상 클래스)
const CAT_META = {
  '운동':    { emoji: '💪', color: 'orange' },
  '식습관':  { emoji: '🥗', color: 'emerald' },
  '생활습관':{ emoji: '🌙', color: 'blue' },
  '멘탈케어':{ emoji: '🧘', color: 'purple' },
};

// ==================== 앱 상태 ====================

// 게임 저장 데이터
let state = {
  level: 1,
  exp: 0,
  streak: 0,
  lastActiveDate: null,
  completions: [],       // { id: string, date: 'YYYY-MM-DD' }[]
  earnedBadges: [],      // badge id[]
};

// UI 상태
let currentPage = 'home';         // 현재 페이지
let homeSelectedCat = null;       // 홈: 선택된 카테고리 (null=그리드, string=드릴다운)
let questsActiveCat = '운동';     // 퀘스트 페이지 활성 탭
let badgeQueue = [];              // 획득 배지 알림 큐

// ==================== 날짜 유틸 ====================

function getToday() {
  return new Date().toISOString().split('T')[0];
}

function getCompletedToday() {
  const today = getToday();
  return state.completions
    .filter(c => c.date === today)
    .map(c => c.id);
}

// ==================== 저장 / 로드 ====================

function loadState() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      // 기존 React 앱 데이터와 호환 — 필드 병합
      state = Object.assign({}, state, parsed);
    }
  } catch (e) {
    console.error('저장 데이터 로드 실패:', e);
  }
  checkStreakReset();
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

// ==================== 스트릭 리셋 ====================

function checkStreakReset() {
  const today = getToday();
  if (state.lastActiveDate && state.lastActiveDate !== today) {
    const diffMs = new Date(today) - new Date(state.lastActiveDate);
    const diffDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
    if (diffDays > 1) {
      // 하루 이상 공백 → 스트릭 초기화
      state.streak = 0;
      state.lastActiveDate = today;
      saveState();
    }
  }
}

// ==================== 게임 로직 ====================

// 레벨업 + 배지 체크 (퀘스트 완료 후 호출)
function evaluateStateAfterComplete(newState, prevLevel) {
  // ── 레벨업 체크 ──
  let leveledUp = false;
  while (newState.exp >= 100) {
    newState.exp -= 100;
    newState.level += 1;
    leveledUp = true;
  }
  if (leveledUp) {
    // 300ms 후 모달 표시 (UI 업데이트 후)
    setTimeout(() => showLevelUpModal(newState.level), 300);
  }

  // ── 배지 체크 ──
  const earnedSet = new Set(newState.earnedBadges);
  const newlyEarned = [];

  const check = (id, condition) => {
    if (condition && !earnedSet.has(id)) {
      earnedSet.add(id);
      newlyEarned.push(id);
    }
  };

  const today = getToday();
  const todayCats = new Set(
    newState.completions
      .filter(c => c.date === today)
      .map(c => QUESTS.find(q => q.id === c.id)?.category)
      .filter(Boolean)
  );

  check('badge_first',    newState.completions.length >= 1);
  check('badge_level_5',  newState.level >= 5);
  check('badge_streak_3', newState.streak >= 3);
  check('badge_water',    newState.completions.filter(c => c.id === 'diet_1').length >= 5);
  check('badge_runner',   newState.completions.filter(c => c.id === 'ex_4').length >= 3);
  check('badge_sleep',    newState.completions.filter(c => c.id === 'life_1').length >= 5);
  check('badge_mental',   newState.completions.filter(
    c => QUESTS.find(q => q.id === c.id)?.category === '멘탈케어'
  ).length >= 5);
  check('badge_master',   todayCats.size >= 4);

  newState.earnedBadges = Array.from(earnedSet);

  // 새로 획득한 배지를 큐에 추가
  if (newlyEarned.length > 0) {
    const wasEmpty = badgeQueue.length === 0;
    badgeQueue.push(...newlyEarned);
    if (wasEmpty) {
      // 레벨업 모달이 있으면 그 후에 배지 표시
      setTimeout(() => showNextBadgeInQueue(), leveledUp ? 3600 : 300);
    }
  }

  return newState;
}

// 퀘스트 완료
function completeQuest(questId) {
  const quest = QUESTS.find(q => q.id === questId);
  if (!quest) return;

  const today = getToday();
  const alreadyDone = state.completions.some(c => c.id === questId && c.date === today);
  if (alreadyDone) return;

  // 새 날이면 스트릭 증가
  let newStreak = state.streak;
  if (state.lastActiveDate !== today) newStreak += 1;

  let newState = {
    ...state,
    exp: state.exp + quest.exp,
    streak: newStreak,
    lastActiveDate: today,
    completions: [...state.completions, { id: questId, date: today }],
  };

  newState = evaluateStateAfterComplete(newState, state.level);
  state = newState;
  saveState();
  render();
}

// 퀘스트 완료 취소 (EXP 차감, 필요시 레벨 다운)
function uncompleteQuest(questId) {
  const quest = QUESTS.find(q => q.id === questId);
  if (!quest) return;

  const today = getToday();
  const wasDone = state.completions.some(c => c.id === questId && c.date === today);
  if (!wasDone) return;

  let newExp = state.exp - quest.exp;
  let newLevel = state.level;

  // EXP 부족 시 레벨 다운
  while (newExp < 0 && newLevel > 1) {
    newLevel -= 1;
    newExp += 100;
  }
  if (newExp < 0) newExp = 0;

  // 해당 퀘스트 완료 기록 1건 제거
  const idx = state.completions.findIndex(c => c.id === questId && c.date === today);
  const newCompletions = [
    ...state.completions.slice(0, idx),
    ...state.completions.slice(idx + 1),
  ];

  state = { ...state, exp: newExp, level: newLevel, completions: newCompletions };
  saveState();
  render();
}

// ==================== 카테고리 통계 ====================

function getCatStats(cat) {
  const completedToday = getCompletedToday();
  const total = QUESTS.filter(q => q.category === cat).length;
  const done  = QUESTS.filter(q => q.category === cat && completedToday.includes(q.id)).length;
  return { total, done };
}

function getTotalExp() {
  return (state.level - 1) * 100 + state.exp;
}

// ==================== HTML 빌더 ====================

// 플레이어 HUD
function buildPlayerHUD() {
  return `
    <div class="player-hud">
      <div class="hud-top">
        <div>
          <div class="level-badge">LEVEL ${state.level}</div>
          <div class="hud-name">핏퀘스트 모험가</div>
        </div>
        <div class="streak-badge">🔥 ${state.streak}일 연속</div>
      </div>
      <div class="exp-label">
        <span>다음 레벨까지</span>
        <span class="exp-value">${state.exp} / 100 EXP</span>
      </div>
      <div class="exp-track">
        <div class="exp-fill" style="width:${state.exp}%"></div>
      </div>
    </div>
  `;
}

// 퀘스트 카드 1개
function buildQuestCard(quest, isCompleted) {
  return `
    <div class="quest-card ${isCompleted ? 'completed' : ''}">
      <div class="quest-info">
        <div class="quest-title">${quest.title}</div>
        <div class="quest-exp">+${quest.exp} EXP</div>
      </div>
      <button
        class="${isCompleted ? 'btn-uncomplete' : 'btn-complete'}"
        data-action="${isCompleted ? 'uncomplete' : 'complete'}"
        data-quest-id="${quest.id}">
        ${isCompleted ? '취소' : '완료'}
      </button>
    </div>
  `;
}

// ==================== 페이지 렌더러 ====================

// 홈 페이지
function buildHome() {
  const completedToday = getCompletedToday();

  if (homeSelectedCat === null) {
    // ── 카테고리 선택 그리드 ──
    const cards = CATEGORIES.map(cat => {
      const meta    = CAT_META[cat];
      const stats   = getCatStats(cat);
      const allDone = stats.done === stats.total;
      const pct     = stats.total > 0 ? (stats.done / stats.total) * 100 : 0;

      return `
        <button class="cat-card color-${meta.color} ${allDone ? 'all-done' : ''}"
                data-action="home-select-cat" data-cat="${cat}">
          ${allDone ? '<span class="cat-done-check">✓</span>' : ''}
          <div class="cat-icon-wrap">${meta.emoji}</div>
          <div>
            <div class="cat-name">${cat}</div>
            <div class="cat-progress-text">${stats.done} / ${stats.total} 완료</div>
          </div>
          <div class="cat-prog-track">
            <div class="cat-prog-fill" style="width:${pct}%"></div>
          </div>
        </button>
      `;
    }).join('');

    return `
      ${buildPlayerHUD()}
      <p class="home-prompt">오늘 어떤 미션을 수행할까요?</p>
      <div class="cat-grid">${cards}</div>
      <div style="margin-top:24px">
        <h2 class="section-title">오늘의 요약</h2>
        <div class="summary-grid">
          <div class="summary-card">
            <div class="summary-num">${completedToday.length}</div>
            <div class="summary-label">완료한 퀘스트</div>
          </div>
          <div class="summary-card">
            <div class="summary-num">${state.earnedBadges.length}</div>
            <div class="summary-label">획득한 배지</div>
          </div>
        </div>
      </div>
    `;
  }

  // ── 카테고리 드릴다운: 해당 카테고리 퀘스트 목록 ──
  const cat   = homeSelectedCat;
  const meta  = CAT_META[cat];
  const stats = getCatStats(cat);

  // 미완료 먼저, 완료 나중 정렬
  const catQuests = [
    ...QUESTS.filter(q => q.category === cat && !completedToday.includes(q.id)),
    ...QUESTS.filter(q => q.category === cat &&  completedToday.includes(q.id)),
  ];

  // 다른 카테고리 빠른 전환 칩
  const chips = CATEGORIES
    .filter(c => c !== cat)
    .map(c => {
      const m = CAT_META[c];
      const s = getCatStats(c);
      return `
        <button class="cat-chip color-${m.color} ${s.done === s.total ? 'all-done' : ''}"
                data-action="home-select-cat" data-cat="${c}">
          ${m.emoji} ${c}
          ${s.done > 0 ? `<span class="chip-count">${s.done}/${s.total}</span>` : ''}
        </button>
      `;
    }).join('');

  const questCards = catQuests.map(q => buildQuestCard(q, completedToday.includes(q.id))).join('');

  const allDoneMsg = stats.done === stats.total
    ? `<div class="all-done-msg">
         <p>${cat} 퀘스트를 모두 완료했어요! 🎉</p>
         <button class="link-btn" data-action="home-back">다른 카테고리 보기</button>
       </div>`
    : '';

  return `
    ${buildPlayerHUD()}
    <div class="cat-detail-header">
      <button class="back-btn" data-action="home-back">←</button>
      <div class="cat-badge-active color-${meta.color}">${meta.emoji} ${cat}</div>
      <span class="cat-count-label">${stats.done}/${stats.total} 완료</span>
    </div>
    <div class="cat-chips">${chips}</div>
    <div class="quest-list">${questCards}${allDoneMsg}</div>
  `;
}

// 퀘스트 페이지
function buildQuests() {
  const completedToday = getCompletedToday();

  const tabs = CATEGORIES.map(cat => `
    <button class="quest-tab ${questsActiveCat === cat ? 'active' : ''}"
            data-action="quests-tab" data-cat="${cat}">${cat}</button>
  `).join('');

  const cards = QUESTS
    .filter(q => q.category === questsActiveCat)
    .map(q => buildQuestCard(q, completedToday.includes(q.id)))
    .join('');

  return `
    <div class="quest-tabs">${tabs}</div>
    <div class="quest-list">${cards}</div>
  `;
}

// 배지 페이지
function buildBadges() {
  const earnedSet = new Set(state.earnedBadges);
  const earned = state.earnedBadges.length;

  const badgeCards = BADGES.map(badge => {
    const isEarned = earnedSet.has(badge.id);
    return `
      <div class="badge-card ${isEarned ? 'earned' : ''}">
        <div class="badge-icon-wrap ${isEarned ? 'earned' : ''}">
          ${isEarned
            ? `<span style="font-size:1.8rem">${badge.icon}</span>`
            : '<span class="badge-lock">🔒</span>'}
        </div>
        <div class="badge-name">${isEarned ? badge.title : '???'}</div>
        <div class="badge-desc">${isEarned ? badge.description : '아직 발견하지 못한 배지'}</div>
      </div>
    `;
  }).join('');

  return `
    <div class="badges-count-row">
      <p><strong>${earned}</strong> / ${BADGES.length} 획득</p>
    </div>
    <div class="badge-grid">${badgeCards}</div>
  `;
}

// 통계 페이지
function buildStats() {
  const catCounts = { '운동': 0, '식습관': 0, '생활습관': 0, '멘탈케어': 0 };
  let totalCompletions = 0;

  state.completions.forEach(c => {
    const q = QUESTS.find(q => q.id === c.id);
    if (q) {
      catCounts[q.category] += 1;
      totalCompletions += 1;
    }
  });

  const bars = totalCompletions === 0
    ? `<div class="stat-empty">아직 완료한 퀘스트가 없습니다.<br>퀘스트를 시작해보세요!</div>`
    : CATEGORIES.map(cat => {
        const count = catCounts[cat];
        const pct   = Math.round((count / totalCompletions) * 100);
        return `
          <div>
            <div class="stat-bar-label">
              <span>${cat}</span>
              <span class="stat-bar-val">${pct}% <span class="stat-bar-count">(${count}회)</span></span>
            </div>
            <div class="stat-bar-track">
              <div class="stat-bar-fill" style="width:${pct}%"></div>
            </div>
          </div>
        `;
      }).join('');

  return `
    <div class="stat-hero">
      <div>
        <p class="stat-hero-label">총 획득 경험치</p>
        <div class="stat-hero-val">${getTotalExp()}</div>
      </div>
      <span class="stat-hero-icon">📈</span>
    </div>
    <div class="stat-cards-row">
      <div class="stat-small-card">
        <div class="stat-small-head">🔥 연속 스트릭</div>
        <div class="stat-small-val">${state.streak}일</div>
      </div>
      <div class="stat-small-card">
        <div class="stat-small-head">🎯 총 완료 퀘스트</div>
        <div class="stat-small-val">${totalCompletions}회</div>
      </div>
    </div>
    <h2 class="section-title">분야별 달성도</h2>
    <div class="stat-bars-card">${bars}</div>
  `;
}

// ==================== 메인 렌더 ====================

const PAGE_TITLES = {
  home: '홈',
  quests: '전체 퀘스트',
  badges: '배지',
  stats: '통계',
};

function render() {
  const content = document.getElementById('app-content');
  const title   = document.getElementById('page-title');

  title.textContent = PAGE_TITLES[currentPage] || '';

  let html = '';
  switch (currentPage) {
    case 'home':   html = buildHome();   break;
    case 'quests': html = buildQuests(); break;
    case 'badges': html = buildBadges(); break;
    case 'stats':  html = buildStats();  break;
  }

  content.innerHTML = html;
  content.classList.remove('page-enter');
  // reflow trick — 클래스를 재적용해 애니메이션 트리거
  void content.offsetHeight;
  content.classList.add('page-enter');

  // 하단 네비 활성 상태 업데이트
  document.querySelectorAll('.nav-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.page === currentPage);
  });
}

// ==================== 라우팅 ====================

function navigate(page) {
  currentPage = page;
  render();
  window.scrollTo(0, 0);
}

// ==================== 이벤트 위임 ====================

document.addEventListener('click', function (e) {
  // 하단 네비 버튼
  const navBtn = e.target.closest('[data-page]');
  if (navBtn && navBtn.dataset.page) {
    navigate(navBtn.dataset.page);
    return;
  }

  // 액션 버튼
  const actionEl = e.target.closest('[data-action]');
  if (!actionEl) return;

  const action  = actionEl.dataset.action;
  const questId = actionEl.dataset.questId;
  const cat     = actionEl.dataset.cat;

  switch (action) {
    case 'complete':
      completeQuest(questId);
      break;

    case 'uncomplete':
      uncompleteQuest(questId);
      break;

    case 'home-select-cat':
      homeSelectedCat = cat;
      render();
      window.scrollTo(0, 0);
      break;

    case 'home-back':
      homeSelectedCat = null;
      render();
      window.scrollTo(0, 0);
      break;

    case 'quests-tab':
      questsActiveCat = cat;
      render();
      break;

    case 'close-levelup':
      closeLevelUpModal();
      break;

    case 'close-badge':
      closeBadgeModal();
      break;
  }
});

// ==================== 레벨업 모달 ====================

function showLevelUpModal(level) {
  const modal = document.getElementById('modal-levelup');
  document.getElementById('levelup-num').textContent = level;
  modal.classList.remove('hidden');
  // 3초 뒤 자동 닫힘
  setTimeout(closeLevelUpModal, 3000);
}

function closeLevelUpModal() {
  const modal = document.getElementById('modal-levelup');
  if (modal.classList.contains('hidden')) return;
  modal.classList.add('hidden');
  // 레벨업 모달 닫힌 후 배지 큐 확인
  if (badgeQueue.length > 0) {
    setTimeout(showNextBadgeInQueue, 350);
  }
}

// 레벨업 모달 배경·버튼 클릭
document.getElementById('modal-levelup').addEventListener('click', function (e) {
  if (e.target === this || e.target.id === 'levelup-close-btn') {
    closeLevelUpModal();
  }
});

// ==================== 배지 획득 모달 ====================

function showNextBadgeInQueue() {
  if (badgeQueue.length === 0) return;
  const badgeId = badgeQueue[0];
  const badge   = BADGES.find(b => b.id === badgeId);
  if (!badge) {
    badgeQueue.shift();
    showNextBadgeInQueue();
    return;
  }
  document.getElementById('badge-modal-icon').textContent  = badge.icon;
  document.getElementById('badge-modal-title').textContent = badge.title;
  document.getElementById('badge-modal-desc').textContent  = badge.description;
  document.getElementById('modal-badge').classList.remove('hidden');
}

function closeBadgeModal() {
  const modal = document.getElementById('modal-badge');
  if (modal.classList.contains('hidden')) return;
  modal.classList.add('hidden');
  badgeQueue.shift();
  // 다음 배지가 있으면 순차 표시
  if (badgeQueue.length > 0) {
    setTimeout(showNextBadgeInQueue, 350);
  }
}

// 배지 모달 배경·버튼 클릭
document.getElementById('modal-badge').addEventListener('click', function (e) {
  if (e.target === this || e.target.id === 'badge-close-btn') {
    closeBadgeModal();
  }
});

// ==================== 초기화 ====================

document.addEventListener('DOMContentLoaded', function () {
  loadState();
  render();
});
