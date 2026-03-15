// ══════════════════════════════════════════════
// PomoPixel — Main Application Logic
// ══════════════════════════════════════════════

// ─── DATA ────────────────────────────────────
const characters = [
  { name:'Kiko', species:'Cute Companion', emoji:'🐱', locked:false, style:'anime-cute',
    colors:{ body:'#FFB7D5', bodyDark:'#E890B0', eye:'#2D1B69', cheek:'#FF6B9D', accent:'#FFF0F5' }},
  { name:'Ryuu', species:'Strong Guardian', emoji:'🐉', locked:false, style:'anime-cool',
    colors:{ body:'#4A6FA5', bodyDark:'#2D4A7A', eye:'#FF4444', cheek:'#6B8FCC', accent:'#C0D8FF' }},
  { name:'Mochi', species:'Sweet Spirit', emoji:'🍡', locked:true, style:'anime-cute',
    colors:{ body:'#B8E6B8', bodyDark:'#7CC47C', eye:'#2D5A2D', cheek:'#FFB7B7', accent:'#E8FFE8' }},
  { name:'Blaze', species:'Fire Champion', emoji:'🔥', locked:true, style:'anime-cool',
    colors:{ body:'#FF8844', bodyDark:'#CC5500', eye:'#FFD700', cheek:'#FF6600', accent:'#FFDDBB' }},
  { name:'Luna', species:'Moon Guardian', emoji:'🌙', locked:true, style:'anime-cute',
    colors:{ body:'#C4B5FD', bodyDark:'#8B7BCF', eye:'#312E81', cheek:'#DDD6FE', accent:'#EDE9FE' }},
  { name:'Zephyr', species:'Storm Warrior', emoji:'⚡', locked:true, style:'anime-cool',
    colors:{ body:'#374151', bodyDark:'#1F2937', eye:'#00FFFF', cheek:'#4B5563', accent:'#9CA3AF' }},
];

const scenes = [
  { name:'Void', icon:'🌌', locked:false, unlockLv:0,
    bg:'linear-gradient(135deg, #0a0a1a 0%, #0d0d2a 50%, #0a0a1a 100%)',
    particles:{ color:'rgba(124,110,255,', count:20, sizeRange:[1,3], speedRange:[15,30], driftRange:[-40,40] }},
  { name:'Forest', icon:'🌲', locked:false, unlockLv:0,
    bg:'linear-gradient(170deg, #0a1a0f 0%, #0d2a18 40%, #1a3d25 70%, #0a1a0f 100%)',
    particles:{ color:'rgba(100,200,100,', count:15, sizeRange:[1,4], speedRange:[20,40], driftRange:[-20,20] }},
  { name:'Ocean', icon:'🌊', locked:false, unlockLv:0,
    bg:'linear-gradient(170deg, #050d1a 0%, #0a1e3d 40%, #0d2a4a 70%, #050d1a 100%)',
    particles:{ color:'rgba(100,180,255,', count:18, sizeRange:[1,3], speedRange:[18,35], driftRange:[-50,50] }},
  { name:'Sakura', icon:'🌸', locked:false, unlockLv:0,
    bg:'linear-gradient(170deg, #1a0a15 0%, #2a0d20 40%, #3d1a30 70%, #1a0a15 100%)',
    particles:{ color:'rgba(255,180,200,', count:25, sizeRange:[2,5], speedRange:[12,25], driftRange:[-60,60] }},
  { name:'Space', icon:'🚀', locked:true, unlockLv:5,
    bg:'linear-gradient(170deg, #000005 0%, #0a0020 50%, #000005 100%)',
    particles:{ color:'rgba(200,200,255,', count:30, sizeRange:[1,2], speedRange:[25,50], driftRange:[-10,10] }},
  { name:'Sunset', icon:'🌅', locked:true, unlockLv:8,
    bg:'linear-gradient(170deg, #1a0a05 0%, #2d1500 50%, #1a0a05 100%)',
    particles:{ color:'rgba(255,180,100,', count:12, sizeRange:[1,3], speedRange:[15,30], driftRange:[-30,30] }},
];

// Daily missions — set by the character
const dailyMissions = [
  { id:'focus4', text:'Complete 4 focus sessions', target:4, icon:'🎯', xpReward:50 },
  { id:'breaks', text:'Take all 3 break types today', target:3, icon:'☕', xpReward:30 },
  { id:'focus2h', text:'Focus for 2h total', target:120, icon:'⏱️', xpReward:75 },
];

let charIdx = 0, sceneIdx = 0, xp = 0, xpMax = 100, level = 1;
let pomosDone = 0, canFeed = false, mood = 'neutral';
const DAILY_GOAL = 8;

// Mission progress tracking
let missionProgress = { focus4: 0, breaks: 0, focus2h: 0 };
let missionsCompleted = { focus4: false, breaks: false, focus2h: false };
let breaksTaken = { short: false, long: false, focus: false };

// Neglect / engagement state
let lastFocusTime = Date.now();
let neglectCheckInterval = null;
let microEventInterval = null;
let microEventTimeout = null;

// Daily return reward
let lastVisitDate = localStorage.getItem('pomopixel_lastVisit') || '';

// ─── PARTICLES ───────────────────────────────
function spawnParticles() {
  const container = document.getElementById('sceneParticles');
  container.innerHTML = '';
  const s = scenes[sceneIdx];
  if (!s.particles) return;
  const p = s.particles;
  for (let i = 0; i < p.count; i++) {
    const el = document.createElement('div');
    el.className = 'particle';
    const size = p.sizeRange[0] + Math.random() * (p.sizeRange[1] - p.sizeRange[0]);
    const speed = p.speedRange[0] + Math.random() * (p.speedRange[1] - p.speedRange[0]);
    const drift = p.driftRange[0] + Math.random() * (p.driftRange[1] - p.driftRange[0]);
    const opacity = 0.15 + Math.random() * 0.25;
    const left = Math.random() * 100;
    const delay = Math.random() * speed;
    el.style.cssText = `width:${size}px;height:${size}px;left:${left}%;background:${p.color}${opacity});--p-opacity:${opacity};--p-drift:${drift}px;animation-duration:${speed}s;animation-delay:-${delay}s;`;
    container.appendChild(el);
  }
}

// ─── CHARACTER RENDERING (pixel art SVG) ─────
function renderCharacter(idx, moodOverride) {
  const c = characters[idx], col = c.colors;
  const currentMood = moodOverride || mood;
  // Tired eyes: half-closed (smaller eye rects)
  const isTired = currentMood === 'tired' || currentMood === 'sad';

  if (c.style === 'anime-cool') {
    const eyeH = isTired ? 1 : 2;
    const eyeY = isTired ? 6 : 5;
    return `<svg width="96" height="112" viewBox="0 0 20 22" style="image-rendering:pixelated;" xmlns="http://www.w3.org/2000/svg">
      <rect x="3" y="0" width="1" height="2" fill="${col.bodyDark}"/><rect x="16" y="0" width="1" height="2" fill="${col.bodyDark}"/>
      <rect x="4" y="1" width="1" height="1" fill="${col.body}"/><rect x="15" y="1" width="1" height="1" fill="${col.body}"/>
      <rect x="5" y="2" width="10" height="2" fill="${col.bodyDark}"/><rect x="4" y="3" width="12" height="1" fill="${col.body}"/>
      <rect x="3" y="4" width="14" height="6" fill="${col.body}"/><rect x="3" y="4" width="1" height="6" fill="${col.bodyDark}"/><rect x="16" y="4" width="1" height="6" fill="${col.bodyDark}"/>
      <rect x="5" y="${eyeY}" width="3" height="${eyeH}" fill="${col.eye}"/><rect x="12" y="${eyeY}" width="3" height="${eyeH}" fill="${col.eye}"/>
      ${isTired ? '' : `<rect x="5" y="5" width="1" height="1" fill="#fff"/><rect x="12" y="5" width="1" height="1" fill="#fff"/>`}
      <rect x="8" y="8" width="4" height="1" fill="${col.bodyDark}"/>${isTired ? `<rect x="9" y="8" width="2" height="1" fill="${col.bodyDark}"/>` : `<rect x="11" y="7" width="1" height="1" fill="${col.bodyDark}"/>`}
      <rect x="5" y="10" width="10" height="1" fill="${col.bodyDark}"/>
      <rect x="3" y="11" width="14" height="6" fill="${col.body}"/><rect x="2" y="11" width="1" height="6" fill="${col.bodyDark}"/><rect x="17" y="11" width="1" height="6" fill="${col.bodyDark}"/>
      <rect x="7" y="12" width="6" height="3" fill="${col.bodyDark}"/><rect x="8" y="12" width="4" height="1" fill="${col.accent}"/>
      <rect x="3" y="16" width="14" height="1" fill="${col.eye}"/>
      <rect x="0" y="11" width="2" height="4" fill="${col.body}"/><rect x="18" y="11" width="2" height="4" fill="${col.body}"/>
      <rect x="0" y="15" width="2" height="1" fill="${col.bodyDark}"/><rect x="18" y="15" width="2" height="1" fill="${col.bodyDark}"/>
      <rect x="4" y="17" width="5" height="4" fill="${col.body}"/><rect x="11" y="17" width="5" height="4" fill="${col.body}"/>
      <rect x="3" y="17" width="1" height="4" fill="${col.bodyDark}"/><rect x="9" y="17" width="2" height="4" fill="${col.bodyDark}"/><rect x="16" y="17" width="1" height="4" fill="${col.bodyDark}"/>
      <rect x="4" y="21" width="5" height="1" fill="${col.bodyDark}"/><rect x="11" y="21" width="5" height="1" fill="${col.bodyDark}"/>
      <g class="hat-slot" style="display:none;"><rect x="5" y="0" width="10" height="2" fill="#FFD700"/><rect x="7" y="-1" width="6" height="1" fill="#FFD700"/><rect x="9" y="-2" width="2" height="1" fill="#FF4444"/></g>
    </svg>`;
  }
  const eyeH = isTired ? 2 : 3;
  const eyeY = isTired ? 5 : 4;
  return `<svg width="96" height="106" viewBox="0 0 18 20" style="image-rendering:pixelated;" xmlns="http://www.w3.org/2000/svg">
    <rect x="2" y="0" width="2" height="3" fill="${col.body}"/><rect x="1" y="1" width="1" height="2" fill="${col.bodyDark}"/><rect x="4" y="0" width="1" height="1" fill="${col.bodyDark}"/>
    <rect x="14" y="0" width="2" height="3" fill="${col.body}"/><rect x="17" y="1" width="1" height="2" fill="${col.bodyDark}"/><rect x="13" y="0" width="1" height="1" fill="${col.bodyDark}"/>
    <rect x="4" y="1" width="10" height="1" fill="${col.bodyDark}"/><rect x="4" y="2" width="10" height="1" fill="${col.body}"/>
    <rect x="3" y="3" width="12" height="7" fill="${col.body}"/><rect x="3" y="3" width="1" height="7" fill="${col.bodyDark}"/><rect x="14" y="3" width="1" height="7" fill="${col.bodyDark}"/>
    <rect x="5" y="${eyeY}" width="3" height="${eyeH}" fill="${col.eye}"/><rect x="10" y="${eyeY}" width="3" height="${eyeH}" fill="${col.eye}"/>
    ${isTired ? '' : `<rect x="5" y="4" width="1" height="1" fill="#fff"/><rect x="10" y="4" width="1" height="1" fill="#fff"/>`}
    ${isTired ? '' : `<rect x="4" y="7" width="2" height="1" fill="${col.cheek}" opacity="0.7"/><rect x="12" y="7" width="2" height="1" fill="${col.cheek}" opacity="0.7"/>`}
    <rect x="8" y="8" width="2" height="1" fill="${col.bodyDark}"/>
    <rect x="4" y="10" width="10" height="1" fill="${col.bodyDark}"/>
    <rect x="4" y="11" width="10" height="5" fill="${col.body}"/><rect x="3" y="11" width="1" height="5" fill="${col.bodyDark}"/><rect x="14" y="11" width="1" height="5" fill="${col.bodyDark}"/>
    <rect x="7" y="12" width="4" height="3" fill="${col.accent}"/>
    <rect x="1" y="11" width="2" height="3" fill="${col.body}"/><rect x="0" y="11" width="1" height="3" fill="${col.bodyDark}"/><rect x="1" y="14" width="2" height="1" fill="${col.bodyDark}"/>
    <rect x="15" y="11" width="2" height="3" fill="${col.body}"/><rect x="17" y="11" width="1" height="3" fill="${col.bodyDark}"/><rect x="15" y="14" width="2" height="1" fill="${col.bodyDark}"/>
    <rect x="5" y="16" width="3" height="3" fill="${col.body}"/><rect x="10" y="16" width="3" height="3" fill="${col.body}"/>
    <rect x="4" y="16" width="1" height="3" fill="${col.bodyDark}"/><rect x="8" y="16" width="2" height="3" fill="${col.bodyDark}"/><rect x="13" y="16" width="1" height="3" fill="${col.bodyDark}"/>
    <rect x="5" y="19" width="3" height="1" fill="${col.bodyDark}"/><rect x="10" y="19" width="3" height="1" fill="${col.bodyDark}"/>
    <g class="hat-slot" style="display:none;"><rect x="4" y="-1" width="10" height="2" fill="#FFD700"/><rect x="6" y="-2" width="6" height="1" fill="#FFD700"/><rect x="8" y="-3" width="2" height="1" fill="#FF4444"/></g>
  </svg>`;
}

// ─── UI UPDATES ──────────────────────────────
function updateCharDisplay() {
  const c = characters[charIdx];
  document.getElementById('charSprite').innerHTML = renderCharacter(charIdx);
  document.getElementById('charName').textContent = c.name;
  document.getElementById('charSpecies').textContent = c.species + ' — Lv.' + level;
  document.getElementById('charLvlBadge').textContent = 'Lv.' + level;
  document.querySelectorAll('.char-grid .char-slot').forEach((s, i) => s.classList.toggle('active', i === charIdx));
  updateCharXP();
  applyMoodAnimation();
}

function updateCharXP() {
  const pct = Math.min((xp / xpMax) * 100, 100);
  document.getElementById('charXpFill').style.width = pct + '%';
  document.getElementById('charXpLabel').textContent = xp + ' / ' + xpMax + ' XP';
  document.getElementById('charXpLvl').textContent = 'Lv.' + level;
}

function buildCharGrid() {
  document.getElementById('charGrid').innerHTML = characters.map((c, i) =>
    `<div class="char-slot ${i === charIdx ? 'active' : ''} ${c.locked ? 'locked' : ''}" onclick="selectChar(${i})"><span>${c.emoji}</span><span class="char-slot-name">${c.name}</span></div>`
  ).join('');
}

function buildSceneGrid() {
  document.getElementById('sceneGrid').innerHTML = scenes.map((s, i) => {
    const lockLabel = s.locked ? `<span class="unlock-label">Lv.${s.unlockLv}</span>` : '';
    return `<div class="bg-option ${i === sceneIdx ? 'active' : ''} ${s.locked ? 'locked' : ''}" style="background:${s.bg};" onclick="selectScene(${i})"><span>${s.icon} ${s.name}</span>${lockLabel}</div>`;
  }).join('');
}

function buildPomoTrack() {
  let dots = '';
  for (let i = 0; i < DAILY_GOAL; i++) {
    if (i < pomosDone) dots += '<div class="pomo-dot done"></div>';
    else if (i === pomosDone) dots += '<div class="pomo-dot current"></div>';
    else dots += '<div class="pomo-dot"></div>';
  }
  document.getElementById('pomoTrack').innerHTML = dots;
}

function updatePomoLabel() {
  document.getElementById('pomoLabel').textContent = pomosDone === 1 ? 'Pomodoro' : 'Pomodoros';
  document.getElementById('goalCurrent').textContent = pomosDone;
}

// ─── DAILY MISSIONS ──────────────────────────
function buildMissions() {
  const container = document.getElementById('missionList');
  container.innerHTML = dailyMissions.map(m => {
    const progress = missionProgress[m.id] || 0;
    const done = missionsCompleted[m.id];
    const pct = Math.min((progress / m.target) * 100, 100);
    return `<div class="mission-item ${done ? 'done' : ''}">
      <div class="mission-icon">${m.icon}</div>
      <div class="mission-info">
        <div class="mission-text">${m.text}</div>
        <div class="mission-bar-wrap"><div class="mission-bar-fill" style="width:${pct}%"></div></div>
        <div class="mission-meta">${done ? '✅ Complete' : `${progress}/${m.target}`}<span class="mission-xp">+${m.xpReward} XP</span></div>
      </div>
    </div>`;
  }).join('');
}

function updateMissionProgress() {
  // focus4 = pomos done
  missionProgress.focus4 = Math.min(pomosDone, 4);
  // focus2h = total focus minutes
  missionProgress.focus2h = Math.min(pomosDone * 25, 120);

  dailyMissions.forEach(m => {
    if (!missionsCompleted[m.id] && missionProgress[m.id] >= m.target) {
      missionsCompleted[m.id] = true;
      showToast('xp', '🎯', 'Mission Complete!', `${m.text} — +${m.xpReward} XP`);
      addXP(m.xpReward);
      triggerMissionReaction();
    }
  });
  buildMissions();
}

function triggerMissionReaction() {
  const sprite = document.getElementById('charSprite');
  sprite.classList.remove('happy');
  void sprite.offsetWidth;
  sprite.classList.add('happy');
  updateMood('proud');
  setTimeout(() => { sprite.classList.remove('happy'); updateMood('happy'); }, 2000);
  setTimeout(() => updateMood('neutral'), 5000);
}

// ─── CHARACTER / SCENE SELECTION ─────────────
function selectChar(i) {
  if (!characters[i].locked) {
    charIdx = i;
    updateCharDisplay();
    buildCharGrid();
  }
}

function cycleChar(dir) {
  let next = charIdx, attempts = 0;
  do {
    next = (next + dir + characters.length) % characters.length;
    attempts++;
  } while (characters[next].locked && attempts < characters.length);
  if (!characters[next].locked) {
    charIdx = next;
    updateCharDisplay();
    buildCharGrid();
  }
}

function selectScene(i) {
  if (!scenes[i].locked) {
    sceneIdx = i;
    applyScene();
    buildSceneGrid();
  }
}

function cycleScene(dir) {
  let next = sceneIdx, attempts = 0;
  do {
    next = (next + dir + scenes.length) % scenes.length;
    attempts++;
  } while (scenes[next].locked && attempts < scenes.length);
  if (!scenes[next].locked) {
    sceneIdx = next;
    applyScene();
    buildSceneGrid();
  }
}

function applyScene() {
  const s = scenes[sceneIdx];
  document.getElementById('sceneBg').style.background = s.bg;
  document.getElementById('sceneBg').style.opacity = '1';
  document.body.style.background = 'transparent';
  document.getElementById('sceneLabel').textContent = s.icon + ' ' + s.name;
  spawnParticles();
}

// ─── STATUS BADGE ────────────────────────────
function setStatus(text, state) {
  const b = document.getElementById('statusBadge');
  b.className = 'status-badge ' + (state || '');
  b.innerHTML = '<span class="status-dot"></span> ' + text;
}

// ─── MOOD SYSTEM (with visible animations) ───
function updateMood(m) {
  mood = m;
  const moods = {
    neutral: { e: '😊', t: 'Content' },
    happy:   { e: '😄', t: 'Happy!' },
    ecstatic:{ e: '🤩', t: 'Ecstatic!!' },
    fed:     { e: '😋', t: 'Yummy!' },
    proud:   { e: '💪', t: 'Proud!' },
    tired:   { e: '😴', t: 'Tired...' },
    sad:     { e: '😢', t: 'Misses you' },
    excited: { e: '🤗', t: 'Excited!' },
  };
  const d = moods[m] || moods.neutral;
  document.getElementById('moodEmoji').textContent = d.e;
  document.getElementById('moodText').textContent = d.t;

  // Re-render character with mood-appropriate eyes
  if (m === 'tired' || m === 'sad') {
    document.getElementById('charSprite').innerHTML = renderCharacter(charIdx, m);
  }

  applyMoodAnimation();
}

function applyMoodAnimation() {
  const sprite = document.getElementById('charSprite');
  // Remove all mood classes
  sprite.classList.remove('mood-content', 'mood-tired', 'mood-excited', 'mood-sad');

  switch (mood) {
    case 'neutral':
      sprite.classList.add('mood-content');
      break;
    case 'tired':
    case 'sad':
      sprite.classList.add('mood-tired');
      break;
    case 'ecstatic':
    case 'excited':
    case 'proud':
      sprite.classList.add('mood-excited');
      break;
  }
}

// ─── NEGLECT SYSTEM (tamagotchi) ─────────────
function startNeglectCheck() {
  neglectCheckInterval = setInterval(() => {
    if (running) return; // don't nag while focusing
    const hoursSinceLastFocus = (Date.now() - lastFocusTime) / (1000 * 60 * 60);
    // For demo: trigger after 10 seconds of no focus (in production: 6 hours)
    // Using a scaled version: 10s = "6 hours" for testing
    const neglectThresholdMs = 6 * 60 * 60 * 1000; // 6 hours real
    const demoThresholdMs = 30 * 1000; // 30s for quicker demo feedback
    const elapsed = Date.now() - lastFocusTime;

    if (elapsed > demoThresholdMs && mood !== 'tired' && mood !== 'sad') {
      if (elapsed > demoThresholdMs * 2) {
        updateMood('sad');
        setStatus(characters[charIdx].name + ' misses you...', 'paused');
      } else {
        updateMood('tired');
        setStatus(characters[charIdx].name + ' is tired...', 'paused');
      }
    }
  }, 5000);
}

// ─── RANDOM MID-SESSION MICRO-EVENTS ─────────
const microEvents = [
  { emoji: '🪙', text: 'found a coin!', xp: 5 },
  { emoji: '💃', text: 'does a little dance!', xp: 0 },
  { emoji: '📝', text: 'holds up "You got this!"', xp: 0 },
  { emoji: '👋', text: 'waves at you!', xp: 0 },
  { emoji: '⭐', text: 'found a star!', xp: 5 },
  { emoji: '🎵', text: 'hums a tune!', xp: 0 },
  { emoji: '🍀', text: 'found a lucky clover!', xp: 3 },
];

function startMicroEvents() {
  stopMicroEvents();
  scheduleMicroEvent();
}

function scheduleMicroEvent() {
  // Every 8-10 minutes (480-600 seconds), scaled by speed
  const minDelay = 480000 / speedMultiplier;
  const maxDelay = 600000 / speedMultiplier;
  const delay = minDelay + Math.random() * (maxDelay - minDelay);
  microEventTimeout = setTimeout(() => {
    if (running) triggerMicroEvent();
    if (running) scheduleMicroEvent();
  }, delay);
}

function stopMicroEvents() {
  clearTimeout(microEventTimeout);
  microEventTimeout = null;
}

function triggerMicroEvent() {
  const event = microEvents[Math.floor(Math.random() * microEvents.length)];
  const charName = characters[charIdx].name;

  // Show floating emoji
  showMicroEventFloat(event.emoji);

  // Show toast
  showToast('xp', event.emoji, `${charName} ${event.text}`, event.xp > 0 ? `+${event.xp} XP` : 'Keep focusing!');

  if (event.xp > 0) addXP(event.xp);

  // Quick bounce animation
  const sprite = document.getElementById('charSprite');
  sprite.classList.remove('happy');
  void sprite.offsetWidth;
  sprite.classList.add('happy');
  setTimeout(() => sprite.classList.remove('happy'), 1500);
}

function showMicroEventFloat(emoji) {
  const container = document.getElementById('microEventFloat');
  container.textContent = emoji;
  container.classList.add('show');
  setTimeout(() => container.classList.remove('show'), 2000);
}

// ─── DAILY RETURN REWARD ─────────────────────
function checkDailyReturn() {
  const today = new Date().toISOString().split('T')[0];
  if (lastVisitDate && lastVisitDate !== today) {
    // New day! Show reward
    setTimeout(() => showDailyReward(), 1500);
  }
  lastVisitDate = today;
  localStorage.setItem('pomopixel_lastVisit', today);
}

function showDailyReward() {
  const rewards = [
    { emoji: '🎁', title: 'Welcome Back!', text: 'Daily bonus: +30 XP', xp: 30 },
    { emoji: '🌟', title: 'New Day!', text: 'Daily bonus: +25 XP', xp: 25 },
    { emoji: '💎', title: 'You Returned!', text: 'Daily bonus: +35 XP', xp: 35 },
  ];
  const r = rewards[Math.floor(Math.random() * rewards.length)];

  document.getElementById('dailyRewardEmoji').textContent = r.emoji;
  document.getElementById('dailyRewardTitle').textContent = r.title;
  document.getElementById('dailyRewardText').textContent = r.text;
  document.getElementById('dailyRewardOverlay').classList.add('show');

  // Store reward XP to add on dismiss
  document.getElementById('dailyRewardOverlay').dataset.xp = r.xp;
}

function closeDailyReward() {
  const overlay = document.getElementById('dailyRewardOverlay');
  const xpAmount = parseInt(overlay.dataset.xp) || 25;
  overlay.classList.remove('show');
  addXP(xpAmount);
  showToast('xp', '🎁', 'Daily Reward!', `+${xpAmount} XP`);
}

// ─── TIMER ENGINE ────────────────────────────
let totalSeconds = 25 * 60, remainingSeconds = totalSeconds;
let running = false, interval = null, speedMultiplier = 1;
const circumference = 2 * Math.PI * 152;

function updateTimerDisplay() {
  const m = Math.floor(remainingSeconds / 60);
  const s = remainingSeconds % 60;
  document.getElementById('timerDisplay').textContent =
    String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0');
  const pct = 1 - (remainingSeconds / totalSeconds);
  const off = circumference - (pct * circumference);
  document.getElementById('timerProgress').style.strokeDashoffset = off;
  document.getElementById('glowRing').style.strokeDashoffset = off;
}

function toggleTimer() { running ? pauseTimer() : startTimer(); }

function startTimer() {
  running = true;
  lastFocusTime = Date.now();
  document.getElementById('playIcon').style.display = 'none';
  document.getElementById('pauseIcon').style.display = '';
  document.getElementById('startLabel').textContent = 'Pause';
  setStatus('Focusing', 'focusing');
  // Reset mood from neglect
  if (mood === 'tired' || mood === 'sad') {
    updateMood('neutral');
    document.getElementById('charSprite').innerHTML = renderCharacter(charIdx);
  }
  interval = setInterval(() => {
    remainingSeconds--;
    if (remainingSeconds <= 0) { remainingSeconds = 0; completePomodoro(); }
    updateTimerDisplay();
  }, 1000 / speedMultiplier);
  startMicroEvents();
}

function pauseTimer() {
  running = false;
  clearInterval(interval);
  stopMicroEvents();
  document.getElementById('playIcon').style.display = '';
  document.getElementById('pauseIcon').style.display = 'none';
  document.getElementById('startLabel').textContent = 'Start';
  setStatus('Paused', 'paused');
}

function resetTimer() {
  pauseTimer();
  remainingSeconds = totalSeconds;
  updateTimerDisplay();
  setStatus('Ready', '');
}

function skipTimer() {
  if (running) clearInterval(interval);
  running = false;
  stopMicroEvents();
  remainingSeconds = 0;
  updateTimerDisplay();
  completePomodoro();
}

function setMode(btn, mins) {
  document.querySelectorAll('.mode-btn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  pauseTimer();
  totalSeconds = mins * 60;
  remainingSeconds = totalSeconds;
  updateTimerDisplay();
  const labels = { 25: 'Focus Session', 5: 'Short Break', 15: 'Long Break' };
  document.getElementById('timerLabelText').textContent = labels[mins] || 'Session';
  document.getElementById('customMin').value = mins;
  setStatus('Ready', '');

  // Track breaks for mission
  if (mins === 5) breaksTaken.short = true;
  if (mins === 15) breaksTaken.long = true;
  if (mins === 25) breaksTaken.focus = true;
  missionProgress.breaks = Object.values(breaksTaken).filter(Boolean).length;
  updateMissionProgress();
}

function setCustomTime() {
  const mins = parseInt(document.getElementById('customMin').value) || 25;
  document.querySelectorAll('.mode-btn').forEach(b => b.classList.remove('active'));
  pauseTimer();
  totalSeconds = mins * 60;
  remainingSeconds = totalSeconds;
  updateTimerDisplay();
  document.getElementById('timerLabelText').textContent = mins + ' Min Session';
  setStatus('Ready', '');
}

// ─── POMODORO COMPLETION ─────────────────────
function completePomodoro() {
  pauseTimer();
  lastFocusTime = Date.now();
  pomosDone++;
  document.getElementById('pomoCount').textContent = pomosDone;
  updatePomoLabel();
  const totalMin = pomosDone * 25;
  document.getElementById('focusTime').textContent =
    totalMin >= 60 ? Math.floor(totalMin / 60) + 'h ' + totalMin % 60 + 'm' : totalMin + 'm';
  buildPomoTrack();
  addXP(25);
  showToast('complete', '✅', 'Pomodoro Complete!', '+25 XP earned');
  const sprite = document.getElementById('charSprite');
  sprite.classList.add('happy');
  updateMood('happy');
  setStatus('Complete!', 'complete');
  setTimeout(() => { sprite.classList.remove('happy'); setStatus('Ready', ''); }, 2500);
  setTimeout(() => { remainingSeconds = totalSeconds; updateTimerDisplay(); updateMood('neutral'); }, 2500);

  // Update missions
  breaksTaken.focus = true;
  updateMissionProgress();
}

// ─── XP + LEVELING ──────────────────────────
function addXP(amount) {
  xp += amount;
  const g = document.getElementById('xpGain');
  g.textContent = '+' + amount + ' XP';
  g.classList.add('show');
  setTimeout(() => g.classList.remove('show'), 2500);
  if (xp >= xpMax) levelUp();
  updateXPBar();
  updateCharXP();
}

function updateXPBar() {
  document.getElementById('xpFill').style.width = Math.min((xp / xpMax) * 100, 100) + '%';
  document.getElementById('xpCurrent').textContent = xp;
  document.getElementById('xpMax').textContent = xpMax;
  document.getElementById('lvlBadge').textContent = level;
  document.getElementById('lvlNum').textContent = level;
}

function levelUp() {
  xp -= xpMax;
  level++;
  xpMax = Math.floor(xpMax * 1.5);
  updateXPBar();
  updateCharXP();
  updateMood('ecstatic');
  const sprite = document.getElementById('charSprite');
  sprite.classList.add('happy');
  setTimeout(() => sprite.classList.remove('happy'), 2000);

  // Show food after level up
  canFeed = true;
  const food = document.getElementById('foodItem');
  food.classList.add('visible');
  food.classList.remove('eaten');
  food.textContent = ['🍎','🍕','🍩','🍰','🧁','🍓','🥝','🍇','🍒'][Math.floor(Math.random() * 9)];

  // Enhanced level up overlay with particles
  const rewards = [
    { emoji: '⭐', sub: 'Your companion is overjoyed!', reward: '🍎 Feed your companion!' },
    { emoji: '🔥', sub: 'New evolution unlocked!', reward: '✨ Companion grew stronger!' },
    { emoji: '🎨', sub: 'New cosmetic!', reward: '👑 Crown unlocked!' },
    { emoji: '🌸', sub: 'New scene!', reward: '🌲 Forest unlocked!' },
  ];
  const r = rewards[(level - 2) % rewards.length];
  document.getElementById('lvlEmoji').textContent = r.emoji;
  document.getElementById('lvlTitle').textContent = 'Level ' + level + '!';
  document.getElementById('lvlSub').textContent = r.sub;
  document.getElementById('lvlReward').textContent = r.reward;
  document.getElementById('lvlCharPreview').innerHTML = renderCharacter(charIdx);
  document.getElementById('levelupOverlay').classList.add('show');
  spawnLevelUpParticles();
  document.getElementById('charSpecies').textContent = characters[charIdx].species + ' — Lv.' + level;
  document.getElementById('charLvlBadge').textContent = 'Lv.' + level;
}

function spawnLevelUpParticles() {
  const container = document.getElementById('lvlParticles');
  container.innerHTML = '';
  const emojis = ['⭐','✨','🎉','🎊','💫','🌟','💎'];
  for (let i = 0; i < 20; i++) {
    const el = document.createElement('div');
    el.className = 'lvl-particle';
    el.textContent = emojis[Math.floor(Math.random() * emojis.length)];
    el.style.left = Math.random() * 100 + '%';
    el.style.animationDelay = Math.random() * 1.5 + 's';
    el.style.animationDuration = (1.5 + Math.random() * 2) + 's';
    container.appendChild(el);
  }
}

function closeLevelUp() {
  document.getElementById('levelupOverlay').classList.remove('show');
  showToast('levelup', '🎊', 'Level ' + level + '!', 'Feed your companion!');
}

// ─── FEEDING ─────────────────────────────────
function feedChar() {
  if (!canFeed) return;
  const food = document.getElementById('foodItem');
  food.classList.add('eaten');
  canFeed = false;
  const sprite = document.getElementById('charSprite');
  sprite.classList.add('fed');
  updateMood('fed');
  setStatus('Yummy!!', 'complete');
  showToast('feed', '💗', characters[charIdx].name + ' is happy!', '+10 XP bonus');
  addXP(10);
  setTimeout(() => {
    sprite.classList.remove('fed');
    food.classList.remove('visible', 'eaten');
    updateMood('happy');
    setStatus('Happy!', '');
  }, 2000);
  setTimeout(() => { updateMood('neutral'); setStatus('Ready', ''); }, 5000);
}

// ─── TOASTS ──────────────────────────────────
function showToast(type, icon, text, sub) {
  const t = document.getElementById('rewardToast');
  t.className = 'reward-toast toast-' + type;
  document.getElementById('toastIcon').textContent = icon;
  document.getElementById('toastText').textContent = text;
  document.getElementById('toastSub').textContent = sub;
  t.classList.add('show');
  setTimeout(() => t.classList.remove('show'), 3500);
}

// ─── COSMETICS ───────────────────────────────
function setCosmeticHat(idx, el) {
  document.querySelectorAll('.hat-slot').forEach(h => h.style.display = idx >= 0 ? '' : 'none');
  el.closest('.cosmetics-row').querySelectorAll('.cosmetic-item').forEach(c => c.classList.remove('active'));
  el.classList.add('active');
}

// ─── DEV TOOLS ───────────────────────────────
document.addEventListener('keydown', e => {
  if (e.shiftKey && e.key === 'F') {
    speedMultiplier = speedMultiplier === 1 ? 50 : 1;
    document.getElementById('speedBadge').classList.toggle('show', speedMultiplier > 1);
    if (running) {
      clearInterval(interval);
      interval = setInterval(() => {
        remainingSeconds--;
        if (remainingSeconds <= 0) { remainingSeconds = 0; completePomodoro(); }
        updateTimerDisplay();
      }, 1000 / speedMultiplier);
      stopMicroEvents();
      startMicroEvents();
    }
  }
});

function devEvolveChar() {
  showToast('levelup', '✨', 'DEV: Evolution', 'Stage cycling');
}

// ─── WEATHER (London) ────────────────────────
async function fetchWeather() {
  try {
    const wx = await fetch('https://wttr.in/London?format=j1').then(r => r.json());
    const cur = wx.current_condition[0];
    const code = parseInt(cur.weatherCode);
    let icon = '☀️';
    if (code >= 113 && code <= 116) icon = '⛅';
    if (code >= 119 && code <= 143) icon = '☁️';
    if (code >= 176) icon = '🌧️';
    if (code === 113) icon = '☀️';
    document.getElementById('weatherIcon').textContent = icon;
    document.getElementById('weatherTemp').textContent = cur.temp_C + '°C';
    document.getElementById('weatherLoc').textContent = 'London, UK';
  } catch (e) {
    document.getElementById('weatherIcon').textContent = '🌤️';
    document.getElementById('weatherTemp').textContent = '15°C';
    document.getElementById('weatherLoc').textContent = 'London, UK';
  }
}

// ─── CUSTOM TIME AUTO-APPLY ──────────────────
function setupCustomTimeInput() {
  const input = document.getElementById('customMin');
  input.addEventListener('blur', () => setCustomTime());
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { setCustomTime(); input.blur(); } });
}

// ─── INIT ────────────────────────────────────
document.getElementById('timerProgress').style.strokeDasharray = circumference;
document.getElementById('timerProgress').style.strokeDashoffset = circumference;
document.getElementById('glowRing').style.strokeDasharray = circumference;
document.getElementById('glowRing').style.strokeDashoffset = circumference;

updateCharDisplay();
buildCharGrid();
buildSceneGrid();
buildPomoTrack();
applyScene();
updateXPBar();
updatePomoLabel();
buildMissions();
fetchWeather();
setupCustomTimeInput();
startNeglectCheck();
checkDailyReturn();
