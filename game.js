/**
 * GAME 2: SPEEDWAY NUMBER COMPARISON — RETRO ARCADE RACING ENGINE
 * Cambridge Year 4 Number Comparison (<, >, =) & Place Value
 * StuCent Sandboxed Runtime Compatible
 */

(() => {
  'use strict';

  const doc = typeof root !== 'undefined' ? root : document;
  const gameCtx = typeof game !== 'undefined' ? game : (window.game || null);

  const safeStorage = {
    getItem(key) {
      try { return (typeof window !== 'undefined' && window.localStorage) ? window.localStorage.getItem(key) : null; } catch (e) { return null; }
    },
    setItem(key, val) {
      try { if (typeof window !== 'undefined' && window.localStorage) window.localStorage.setItem(key, val); } catch (e) {}
    }
  };

  function getEl(id) {
    try {
      if (doc && typeof doc.getElementById === 'function') {
        const el = doc.getElementById(id);
        if (el) return el;
      }
      if (doc && typeof doc.querySelector === 'function') {
        const el = doc.querySelector('#' + id);
        if (el) return el;
      }
    } catch (e) {}
    try {
      if (typeof document !== 'undefined' && typeof document.getElementById === 'function') {
        return document.getElementById(id);
      }
    } catch (e) {}
    return null;
  }

  function queryAll(sel) {
    try {
      if (doc && typeof doc.querySelectorAll === 'function') {
        const res = doc.querySelectorAll(sel);
        if (res && res.length > 0) return res;
      }
    } catch (e) {}
    try {
      if (typeof document !== 'undefined' && typeof document.querySelectorAll === 'function') {
        return document.querySelectorAll(sel);
      }
    } catch (e) {}
    return [];
  }

  // 1. ARCADE SOUND & PROCEDURAL SYNTHWAVE BGM SYNTHESIZER
  // ==========================================================================
  let audioCtx = null;
  let isMuted = safeStorage.getItem('math_games_sound') === 'false';
  let bgmMasterGain = null;
  let bgmInterval = null;
  let bgmStep = 0;

  function initAudio() {
    if (!audioCtx) {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (AudioContextClass) {
        audioCtx = new AudioContextClass();
        bgmMasterGain = audioCtx.createGain();
        bgmMasterGain.gain.setValueAtTime(isMuted ? 0 : 0.05, audioCtx.currentTime);
        bgmMasterGain.connect(audioCtx.destination);
      }
    }
    if (audioCtx && audioCtx.state === 'suspended') {
      audioCtx.resume();
    }
  }

  function startArcadeBGM() {
    initAudio();
    if (!audioCtx || bgmInterval) return;

    // Driving Synthwave Rhythm (124 BPM)
    const bassline = [
      110, 0, 110, 110,  130.8, 0, 110, 0,
      146.8, 0, 146.8, 0, 164.8, 0, 130.8, 0,
      110, 0, 110, 110,  196, 0, 164.8, 0,
      146.8, 0, 130.8, 0, 123.47, 0, 110, 0
    ];

    const leadArp = [
      440, 523.25, 659.25, 880, 523.25, 659.25, 880, 1046.5,
      587.33, 659.25, 880, 1174.66, 659.25, 880, 1046.5, 880,
      440, 523.25, 659.25, 880, 783.99, 659.25, 523.25, 659.25,
      587.33, 523.25, 493.88, 440, 493.88, 523.25, 587.33, 659.25
    ];

    const stepDuration = (60 / 124) / 4;
    bgmStep = 0;

    bgmInterval = setInterval(() => {
      if (isMuted || !audioCtx || !isPlaying || isGameOver) return;
      
      const t = audioCtx.currentTime;
      const idx = bgmStep % 32;

      // Bass note
      const bFreq = bassline[idx];
      if (bFreq > 0) {
        try {
          const osc = audioCtx.createOscillator();
          const gain = audioCtx.createGain();
          const filter = audioCtx.createBiquadFilter();
          osc.type = 'sawtooth';
          osc.frequency.setValueAtTime(bFreq, t);

          filter.type = 'lowpass';
          filter.frequency.setValueAtTime(420, t);

          gain.gain.setValueAtTime(0.08, t);
          gain.gain.exponentialRampToValueAtTime(0.001, t + stepDuration * 1.8);

          osc.connect(filter);
          filter.connect(gain);
          gain.connect(bgmMasterGain);

          osc.start(t);
          osc.stop(t + stepDuration * 1.9);
        } catch (e) {}
      }

      // Arpeggio Lead
      if (idx % 2 === 0) {
        const lFreq = leadArp[idx];
        if (lFreq > 0) {
          try {
            const osc = audioCtx.createOscillator();
            const gain = audioCtx.createGain();
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(lFreq, t);

            gain.gain.setValueAtTime(0.04, t);
            gain.gain.exponentialRampToValueAtTime(0.001, t + stepDuration * 1.4);

            osc.connect(gain);
            gain.connect(bgmMasterGain);

            osc.start(t);
            osc.stop(t + stepDuration * 1.5);
          } catch (e) {}
        }
      }

      bgmStep++;
    }, stepDuration * 1000);
  }

  function stopArcadeBGM() {
    if (bgmInterval) {
      clearInterval(bgmInterval);
      bgmInterval = null;
    }
  }

  function beep(freq, durationMs, type = 'sine', vol = 0.15, delaySec = 0) {
    if (isMuted) return;
    initAudio();
    if (!audioCtx) return;

    try {
      const t = audioCtx.currentTime + delaySec;
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(vol, t);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + durationMs / 1000);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(t);
      osc.stop(t + durationMs / 1000);
    } catch (e) {}
  }

  function playBoostSound(comboMultiplier = 1) {
    const baseFreq = 400 + comboMultiplier * 60;
    beep(baseFreq, 140, 'sawtooth', 0.2);
    beep(baseFreq * 1.33, 180, 'sine', 0.22, 0.05);
    beep(baseFreq * 1.66, 240, 'triangle', 0.2, 0.11);
  }

  function playCrashSound() {
    beep(130, 320, 'sawtooth', 0.3);
    beep(80, 350, 'square', 0.25, 0.06);
    triggerScreenShake(14, 18);
  }

  function playCheckpointSound() {
    [523.25, 659.25, 783.99, 1046.50].forEach((f, i) => {
      beep(f, 150, 'sine', 0.16, i * 0.07);
    });
  }

  function playVictorySound() {
    [523.25, 659.25, 783.99, 1046.50, 1318.5, 1567.98].forEach((f, i) => {
      beep(f, 260, 'sine', 0.22, i * 0.08);
    });
  }

  function playSteerSound() {
    beep(320, 50, 'triangle', 0.07);
  }

  // ==========================================================================
  // 2. CAMBRIDGE YEAR 4 COMPARISON DATA (10 ROUNDS / LAPS)
  // ==========================================================================
  const COMPARISON_ROUNDS = [
    {
      lapNum: 1,
      badge: 'LAP 01 • 3-DIGIT TRIAL',
      prompt: '450  [ ? ]  540',
      numA: 450,
      numB: 540,
      correctSign: '<',
      tip: '4 Hundreds is less than 5 Hundreds: 450 < 540',
      explain: '450 has 4 hundreds, while 540 has 5 hundreds. Therefore, 450 < 540.'
    },
    {
      lapNum: 2,
      badge: 'LAP 02 • 4-DIGIT THOUSANDS',
      prompt: '6,933  [ ? ]  7,067',
      numA: 6933,
      numB: 7067,
      correctSign: '<',
      tip: 'Compare Thousands place: 6,000 < 7,000',
      explain: '6,933 has 6 thousands, while 7,067 has 7 thousands. 6,933 < 7,067.'
    },
    {
      lapNum: 3,
      badge: 'LAP 03 • HUNDREDS PLACE VALUE',
      prompt: '6,850  [ ? ]  6,580',
      numA: 6850,
      numB: 6580,
      correctSign: '>',
      tip: 'Both have 6 Thousands. Compare Hundreds: 800 > 500',
      explain: 'Both start with 6,000. In hundreds, 800 > 500, so 6,850 > 6,580.'
    },
    {
      lapNum: 4,
      badge: 'LAP 04 • TENS PLACE VALUE',
      prompt: '4,372  [ ? ]  4,327',
      numA: 4372,
      numB: 4327,
      correctSign: '>',
      tip: 'Thousands & Hundreds match. Compare Tens: 70 > 20',
      explain: '4,300 matches. Look at tens: 7 tens (70) > 2 tens (20), so 4,372 > 4,327.'
    },
    {
      lapNum: 5,
      badge: 'LAP 05 • EQUAL VALUES',
      prompt: '5,000 + 40  [ ? ]  5,040',
      numA: 5040,
      numB: 5040,
      correctSign: '=',
      tip: '5,000 + 40 = 5,040 (Both sides are equal!)',
      explain: '5,000 + 40 equals 5,040 exactly. Both sides are equal (=).'
    },
    {
      lapNum: 6,
      badge: 'LAP 06 • ZERO AS PLACEHOLDER',
      prompt: '8,004  [ ? ]  8,040',
      numA: 8004,
      numB: 8040,
      correctSign: '<',
      tip: '0 Tens vs 4 Tens: 8,004 < 8,040',
      explain: '8,004 has 0 tens and 4 ones, while 8,040 has 4 tens. 8,004 < 8,040.'
    },
    {
      lapNum: 7,
      badge: 'LAP 07 • TENTHS DECIMALS',
      prompt: '7.4  [ ? ]  7.8',
      numA: 7.4,
      numB: 7.8,
      correctSign: '<',
      tip: 'Whole numbers match (7). Compare tenths: 0.4 < 0.8',
      explain: 'Both have 7 ones. In the tenths column, 4 tenths is less than 8 tenths: 7.4 < 7.8.'
    },
    {
      lapNum: 8,
      badge: 'LAP 08 • WHOLE VS DECIMAL',
      prompt: '9.0  [ ? ]  9',
      numA: 9.0,
      numB: 9,
      correctSign: '=',
      tip: '9.0 has zero tenths, which is equal to whole number 9!',
      explain: '9.0 and 9 represent the exact same value (=).'
    },
    {
      lapNum: 9,
      badge: 'LAP 09 • CLOSE 4-DIGITS',
      prompt: '9,989  [ ? ]  9,998',
      numA: 9989,
      numB: 9998,
      correctSign: '<',
      tip: 'Compare tens column: 80 < 90',
      explain: 'Thousands and hundreds (9,900) match. 89 < 98, so 9,989 < 9,998.'
    },
    {
      lapNum: 10,
      badge: 'LAP 10 • GRAND PRIX FINALE',
      prompt: '3,409  [ ? ]  3,094',
      numA: 3409,
      numB: 3094,
      correctSign: '>',
      tip: 'Compare hundreds: 400 > 0',
      explain: '3,409 has 4 hundreds, while 3,094 has 0 hundreds. 3,409 > 3,094!'
    }
  ];

  // ==========================================================================
  // 3. GAME STATE & RACER VARIABLES
  // ==========================================================================
  let currentLapIdx = 0;
  let score = 0;
  let lives = 3;
  let combo = 1;
  let bestCombo = 1;
  let totalGatesPassed = 0;
  let totalAttempts = 0;
  let timeRemaining = 90;
  let gameTimerInterval = null;
  let gameStartTime = 0;
  let isPlaying = false;
  let isGameOver = false;

  let screenShakeIntensity = 0;

  function triggerScreenShake(intensity = 10, frames = 15) {
    screenShakeIntensity = intensity;
  }

  // 3 Lanes: 0 = Left (< LESS), 1 = Center (= EQUAL), 2 = Right (> MORE)
  const LANES_SIGN = ['<', '=', '>'];
  const LANES_LABELS = ['< LESS', '= EQUAL', '> MORE'];
  let currentLane = 1;
  let targetCarX = 400;

  // Car Physics & Visual State
  const car = {
    x: 400,
    y: 440,
    width: 60,
    height: 90,
    tilt: 0,
    speed: 3.2,
    nitroTimer: 0,
    crashTimer: 0
  };

  // Comfortable Approach Distance (4.5 - 5.5 seconds per gate)
  let roadOffset = 0;
  const GATE_INTERVAL = 2200;
  let gateDistance = 2100;
  let particles = [];
  let skidMarks = [];
  let floatingTexts = [];

  let canvas = null;
  let ctx = null;
  let animationFrameId = null;

  // ==========================================================================
  // 4. SCREEN & HUD MANAGEMENT
  // ==========================================================================
  function setScreen(screenId) {
    const screens = ['start-screen', 'countdown-screen', 'instructions-modal', 'game-over-screen'];
    screens.forEach(id => {
      const el = getEl(id);
      if (el) {
        if (id === screenId) {
          el.classList.remove('hidden');
          el.classList.add('active');
        } else {
          el.classList.add('hidden');
          el.classList.remove('active');
        }
      }
    });
  }

  function updateHUD() {
    const scoreEl = getEl('score-display');
    const timerEl = getEl('timer-display');
    const roundEl = getEl('round-display');
    const comboEl = getEl('combo-display');

    if (scoreEl) scoreEl.textContent = String(score).padStart(6, '0');
    if (timerEl) timerEl.textContent = String(Math.max(0, timeRemaining)).padStart(3, '0');
    if (roundEl) roundEl.textContent = `${String(currentLapIdx + 1).padStart(2, '0')} / 10`;
    if (comboEl) comboEl.textContent = `${combo}x`;

    // Pure SVG Hearts (Zero Emojis)
    const heartsContainer = getEl('lives-container');
    if (heartsContainer) {
      let heartsHtml = '';
      for (let i = 0; i < 3; i++) {
        const isFull = i < lives;
        heartsHtml += `<span class="arcade-heart ${isFull ? 'heart-full' : 'heart-empty'}" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg></span>`;
      }
      heartsContainer.innerHTML = heartsHtml;
    }
  }

  function updateQuestionBillboard() {
    const rData = COMPARISON_ROUNDS[currentLapIdx];
    if (!rData) return;

    const badgeEl = getEl('question-badge');
    const promptEl = getEl('question-prompt');
    const tipEl = getEl('question-tip');

    if (badgeEl) badgeEl.textContent = rData.badge;
    if (promptEl) promptEl.textContent = rData.prompt;
    if (tipEl) tipEl.textContent = rData.tip;

    updateHUD();
  }

  function showHint(text) {
    const hintBanner = getEl('hint-banner');
    const hintText = getEl('hint-text');
    if (hintBanner && hintText) {
      hintText.textContent = text;
      hintBanner.classList.remove('hidden');
      setTimeout(() => {
        hintBanner.classList.add('hidden');
      }, 3800);
    }
  }

  // ==========================================================================
  // 5. RACETRACK LANE COORDINATES & STEERING
  // ==========================================================================
  function getLaneCenterX(laneIdx) {
    const roadLeft = canvas.width * 0.18;
    const roadWidth = canvas.width * 0.64;
    const laneWidth = roadWidth / 3;
    return roadLeft + laneWidth * (laneIdx + 0.5);
  }

  function steerToLane(laneIdx) {
    if (!isPlaying || isGameOver) return;
    const oldLane = currentLane;
    currentLane = Math.max(0, Math.min(2, laneIdx));
    targetCarX = getLaneCenterX(currentLane);
    
    if (oldLane !== currentLane) {
      playSteerSound();
      car.tilt = (currentLane < oldLane) ? -0.22 : 0.22;
      
      skidMarks.push({
        x1: car.x - 20,
        y1: car.y + 20,
        x2: targetCarX - 20,
        y2: car.y + 35,
        alpha: 0.6,
        life: 80
      });
      skidMarks.push({
        x1: car.x + 20,
        y1: car.y + 20,
        x2: targetCarX + 20,
        y2: car.y + 35,
        alpha: 0.6,
        life: 80
      });
    }
  }

  // ==========================================================================
  // 6. GATE PASSING & EVALUATION
  // ==========================================================================
  function checkGateCollision() {
    totalAttempts++;
    const chosenSign = LANES_SIGN[currentLane];
    const rData = COMPARISON_ROUNDS[currentLapIdx];

    if (chosenSign === rData.correctSign) {
      // CORRECT GATE PASSED!
      playBoostSound(combo);
      totalGatesPassed++;
      car.nitroTimer = 40;
      triggerScreenShake(6, 12);
      
      const pts = 60 * combo;
      score += pts;
      combo = Math.min(8, combo + 1);
      if (combo > bestCombo) bestCombo = combo;

      floatingTexts.push({
        x: car.x,
        y: car.y - 45,
        text: `NITRO BOOST! +${pts} PTS!`,
        color: '#fbbf24',
        alpha: 1,
        life: 55
      });

      for (let i = 0; i < 28; i++) {
        const angle = Math.random() * Math.PI * 2;
        const spd = 3 + Math.random() * 7;
        particles.push({
          x: car.x,
          y: car.y - 10,
          vx: Math.cos(angle) * spd,
          vy: Math.sin(angle) * spd,
          radius: 3 + Math.random() * 5,
          color: ['#f59e0b', '#fbbf24', '#38bdf8', '#a855f7', '#10b981', '#ffffff'][Math.floor(Math.random() * 6)],
          alpha: 1,
          life: 45
        });
      }

      if (currentLapIdx + 1 < COMPARISON_ROUNDS.length) {
        currentLapIdx++;
        playCheckpointSound();
        updateQuestionBillboard();
      } else {
        endGame(true);
      }

    } else {
      // INCORRECT GATE CRASH
      playCrashSound();
      lives--;
      combo = 1;
      car.crashTimer = 40;

      floatingTexts.push({
        x: car.x,
        y: car.y - 45,
        text: `WRONG LANE (${chosenSign})! -1 LIFE`,
        color: '#ef4444',
        alpha: 1,
        life: 55
      });

      for (let i = 0; i < 20; i++) {
        particles.push({
          x: car.x + (Math.random() - 0.5) * 35,
          y: car.y + (Math.random() - 0.5) * 35,
          vx: (Math.random() - 0.5) * 4,
          vy: -1 - Math.random() * 4,
          radius: 8 + Math.random() * 10,
          color: '#64748b',
          alpha: 0.85,
          life: 40
        });
      }

      showHint(rData.explain);
      updateHUD();

      if (lives <= 0) {
        endGame(false);
      }
    }
  }

  // ==========================================================================
  // 7. RENDER & UPDATE LOOP
  // ==========================================================================
  function update() {
    if (!isPlaying || isGameOver) return;

    const dx = targetCarX - car.x;
    car.x += dx * 0.22;
    car.y = canvas.height - 110;
    
    car.tilt *= 0.85;

    // Road scroll speed (Comfortable 3.2 base, tuned so players can easily read equations)
    let currentSpeed = 3.2;
    if (car.nitroTimer > 0) currentSpeed = 7.5;
    if (car.crashTimer > 0) currentSpeed = 1.6;

    roadOffset = (roadOffset + currentSpeed) % 60;

    gateDistance -= currentSpeed;
    if (gateDistance <= 40) {
      checkGateCollision();
      gateDistance = GATE_INTERVAL;
    }

    if (car.nitroTimer > 0) car.nitroTimer--;
    if (car.crashTimer > 0) car.crashTimer--;

    if (screenShakeIntensity > 0.1) {
      screenShakeIntensity *= 0.88;
    } else {
      screenShakeIntensity = 0;
    }

    // Skid Marks
    for (let i = skidMarks.length - 1; i >= 0; i--) {
      const sm = skidMarks[i];
      sm.y1 += currentSpeed;
      sm.y2 += currentSpeed;
      sm.alpha -= 0.008;
      sm.life--;
      if (sm.life <= 0 || sm.alpha <= 0 || sm.y1 > canvas.height + 50) {
        skidMarks.splice(i, 1);
      }
    }

    // Particles
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.alpha -= 0.022;
      p.life--;
      if (p.life <= 0 || p.alpha <= 0) {
        particles.splice(i, 1);
      }
    }

    // Floating Texts
    for (let i = floatingTexts.length - 1; i >= 0; i--) {
      const ft = floatingTexts[i];
      ft.y -= 1.1;
      ft.alpha -= 0.018;
      ft.life--;
      if (ft.life <= 0 || ft.alpha <= 0) {
        floatingTexts.splice(i, 1);
      }
    }
  }

  function render() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    ctx.save();
    if (screenShakeIntensity > 0) {
      const sx = (Math.random() - 0.5) * screenShakeIntensity;
      const sy = (Math.random() - 0.5) * screenShakeIntensity;
      ctx.translate(sx, sy);
    }

    // 1. Cyber Night Speedway Atmosphere with City Skyline
    const skyGrad = ctx.createLinearGradient(0, 0, 0, canvas.height * 0.4);
    skyGrad.addColorStop(0, '#060c1a');
    skyGrad.addColorStop(1, '#0f224a');
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, canvas.width, canvas.height * 0.4);

    // City Skyline Silhouettes
    ctx.fillStyle = '#0a1630';
    const numBuildings = 14;
    const bWidth = canvas.width / numBuildings;
    for (let i = 0; i < numBuildings; i++) {
      const bHeight = 35 + ((i * 37) % 55);
      ctx.fillRect(i * bWidth, canvas.height * 0.35 - bHeight, bWidth - 2, bHeight);
      
      // Building windows
      ctx.fillStyle = 'rgba(56, 189, 248, 0.2)';
      for (let wy = canvas.height * 0.35 - bHeight + 6; wy < canvas.height * 0.35 - 8; wy += 12) {
        ctx.fillRect(i * bWidth + 4, wy, bWidth - 10, 4);
      }
      ctx.fillStyle = '#0a1630';
    }

    // Ground grass / shoulder
    ctx.fillStyle = '#0a192f';
    ctx.fillRect(0, canvas.height * 0.35, canvas.width, canvas.height * 0.65);

    // Road Dimensions
    const roadLeft = canvas.width * 0.18;
    const roadRight = canvas.width * 0.82;
    const roadWidth = roadRight - roadLeft;
    const laneWidth = roadWidth / 3;

    // Glowing Neon Asphalt Track
    const roadGrad = ctx.createLinearGradient(0, 0, 0, canvas.height);
    roadGrad.addColorStop(0, '#0d182e');
    roadGrad.addColorStop(1, '#112240');
    ctx.fillStyle = roadGrad;
    ctx.fillRect(roadLeft, 0, roadWidth, canvas.height);

    // Kerbs (Neon Blue & Red Stripes)
    const kerbWidth = 14;
    for (let y = -60 + roadOffset; y < canvas.height; y += 40) {
      const isRed = Math.floor((y - roadOffset) / 40) % 2 === 0;
      ctx.fillStyle = isRed ? '#ef4444' : '#38bdf8';
      ctx.fillRect(roadLeft - kerbWidth, y, kerbWidth, 40);
      ctx.fillRect(roadRight, y, kerbWidth, 40);
    }

    // Skid Marks
    skidMarks.forEach(sm => {
      ctx.save();
      ctx.globalAlpha = Math.max(0, sm.alpha);
      ctx.strokeStyle = '#070d1a';
      ctx.lineWidth = 6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(sm.x1, sm.y1);
      ctx.lineTo(sm.x2, sm.y2);
      ctx.stroke();
      ctx.restore();
    });

    // Dashed Neon Lane Dividers
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 3.5;
    ctx.setLineDash([30, 25]);
    ctx.lineDashOffset = -roadOffset;

    ctx.beginPath();
    ctx.moveTo(roadLeft + laneWidth, 0);
    ctx.lineTo(roadLeft + laneWidth, canvas.height);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(roadLeft + laneWidth * 2, 0);
    ctx.lineTo(roadLeft + laneWidth * 2, canvas.height);
    ctx.stroke();
    ctx.setLineDash([]);

    // 2. Road Surface Lane Badges (<, =, >)
    for (let i = 0; i < 3; i++) {
      const lx = roadLeft + laneWidth * i;
      const isActiveLane = (i === currentLane);
      ctx.save();
      ctx.fillStyle = isActiveLane ? 'rgba(56, 189, 248, 0.18)' : 'rgba(255, 255, 255, 0.03)';
      ctx.fillRect(lx + 6, canvas.height - 180, laneWidth - 12, 80);
      
      ctx.fillStyle = isActiveLane ? '#38bdf8' : 'rgba(255, 255, 255, 0.4)';
      ctx.font = `900 22px 'Fredoka', cursive, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(LANES_LABELS[i], lx + laneWidth / 2, canvas.height - 140);
      ctx.restore();
    }

    // 3. Overhead Comparison Gate Archway
    const gateY = canvas.height - gateDistance;
    if (gateY > -140 && gateY < canvas.height + 60) {
      const scale = Math.max(0.45, Math.min(1.0, (gateY + 120) / (canvas.height * 0.55)));

      ctx.save();
      // Gantry Beam
      ctx.fillStyle = '#0f1d38';
      ctx.fillRect(roadLeft - 24, gateY - 45 * scale, roadWidth + 48, 32 * scale);
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 3;
      ctx.strokeRect(roadLeft - 24, gateY - 45 * scale, roadWidth + 48, 32 * scale);

      // Digital Overhead Question Billboard
      const raceData = COMPARISON_ROUNDS[currentLapIdx];
      if (raceData) {
        const expr = `${raceData.numA.toLocaleString()}   [ ? ]   ${raceData.numB.toLocaleString()}`;
        ctx.fillStyle = '#070d1a';
        ctx.beginPath();
        ctx.roundRect(canvas.width / 2 - 180 * scale, gateY - 95 * scale, 360 * scale, 38 * scale, 10 * scale);
        ctx.fill();
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 2.5;
        ctx.stroke();

        ctx.fillStyle = '#fbbf24';
        ctx.font = `900 ${Math.round(20 * scale)}px 'Fredoka', cursive, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.shadowColor = 'rgba(0,0,0,0.8)';
        ctx.shadowBlur = 4;
        ctx.fillText(expr, canvas.width / 2, gateY - 76 * scale);
        ctx.shadowBlur = 0;
      }

      // 3 Gate Portals (< | = | >)
      for (let i = 0; i < 3; i++) {
        const lx = roadLeft + laneWidth * i;
        const signColor = (i === 0) ? '#2563eb' : (i === 1) ? '#d97706' : '#db2777';
        const isCurrentTarget = (i === currentLane);

        ctx.fillStyle = signColor;
        ctx.beginPath();
        ctx.roundRect(lx + 8, gateY - 12 * scale, laneWidth - 16, 52 * scale, 8 * scale);
        ctx.fill();

        ctx.strokeStyle = isCurrentTarget ? '#ffffff' : 'rgba(255,255,255,0.7)';
        ctx.lineWidth = isCurrentTarget ? 4 : 2;
        ctx.stroke();

        ctx.fillStyle = '#ffffff';
        ctx.font = `900 ${Math.round(30 * scale)}px 'Fredoka', cursive, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(LANES_SIGN[i], lx + laneWidth / 2, gateY + 14 * scale);
      }
      ctx.restore();
    }

    // 4. Nitro Speed Lines
    if (car.nitroTimer > 0) {
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
      ctx.lineWidth = 2.5;
      for (let i = 0; i < 8; i++) {
        const lx = roadLeft + Math.random() * roadWidth;
        const ly = Math.random() * canvas.height;
        ctx.beginPath();
        ctx.moveTo(lx, ly);
        ctx.lineTo(lx, ly + 60);
        ctx.stroke();
      }
    }

    // 5. Draw Player Turbo Race Car (Modern 2D Cartoon Sports Car)
    ctx.save();
    ctx.translate(car.x + (car.crashTimer > 0 ? (Math.random() - 0.5) * 12 : 0), car.y);
    ctx.rotate(car.tilt);

    // Car Shadow
    ctx.beginPath();
    ctx.ellipse(0, 8, 34, 48, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
    ctx.fill();

    // Nitro Flames from Dual Exhaust
    if (car.nitroTimer > 0) {
      ctx.fillStyle = '#f59e0b';
      ctx.beginPath();
      ctx.moveTo(-16, 38);
      ctx.lineTo(-8, 70 + Math.random() * 20);
      ctx.lineTo(0, 38);
      ctx.moveTo(0, 38);
      ctx.lineTo(8, 70 + Math.random() * 20);
      ctx.lineTo(16, 38);
      ctx.closePath();
      ctx.fill();
    }

    // 4 Wide Tires
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(-28, -32, 10, 22); // Front Left
    ctx.fillRect(18, -32, 10, 22);  // Front Right
    ctx.fillRect(-28, 12, 10, 24);  // Rear Left
    ctx.fillRect(18, 12, 10, 24);   // Rear Right

    // Aerodynamic Chassis Body
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.roundRect(-22, -38, 44, 76, 14);
    ctx.fill();
    ctx.strokeStyle = '#991b1b';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Racing Center Stripe
    ctx.fillStyle = '#fbbf24';
    ctx.fillRect(-5, -38, 10, 76);

    // Windshield Tinted Canopy
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.roundRect(-16, -18, 32, 22, 6);
    ctx.fill();

    // Driver Helmet
    ctx.beginPath();
    ctx.arc(0, -6, 8, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(-6, -8, 12, 5); // Visor

    // Rear Spoiler
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(-24, 32, 48, 8);
    ctx.strokeStyle = '#991b1b';
    ctx.lineWidth = 2;
    ctx.strokeRect(-24, 32, 48, 8);

    // Tail lights
    ctx.fillStyle = '#f87171';
    ctx.fillRect(-20, 30, 8, 4);
    ctx.fillRect(12, 30, 8, 4);

    ctx.restore();

    // 6. Render Particles
    particles.forEach(p => {
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.alpha);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });

    // 7. Render Floating Texts
    floatingTexts.forEach(ft => {
      ctx.save();
      ctx.globalAlpha = Math.max(0, ft.alpha);
      ctx.fillStyle = ft.color;
      ctx.font = "900 22px 'Fredoka', cursive, sans-serif";
      ctx.textAlign = 'center';
      ctx.shadowColor = 'rgba(0, 0, 0, 0.9)';
      ctx.shadowBlur = 6;
      ctx.fillText(ft.text, ft.x, ft.y);
      ctx.restore();
    });

    ctx.restore();
  }

  function gameLoop() {
    update();
    render();
    if (isPlaying) {
      animationFrameId = requestAnimationFrame(gameLoop);
    }
  }

  // ==========================================================================
  // 8. START & END GAME
  // ==========================================================================
  function startGame() {
    currentLapIdx = 0;
    currentLane = 1;
    score = 0;
    lives = 3;
    combo = 1;
    bestCombo = 1;
    totalGatesPassed = 0;
    totalAttempts = 0;
    timeRemaining = 90;
    gateDistance = 2100;
    particles = [];
    skidMarks = [];
    floatingTexts = [];
    isPlaying = true;
    isGameOver = false;
    gameStartTime = Date.now();

    targetCarX = getLaneCenterX(currentLane);
    car.x = targetCarX;
    car.tilt = 0;

    setScreen(null);
    updateQuestionBillboard();
    startArcadeBGM();

    if (gameTimerInterval) clearInterval(gameTimerInterval);
    gameTimerInterval = setInterval(() => {
      if (!isPlaying || isGameOver) return;
      timeRemaining--;
      updateHUD();
      if (timeRemaining <= 0) {
        endGame(totalGatesPassed >= 6);
      }
    }, 1000);

    if (animationFrameId) cancelAnimationFrame(animationFrameId);
    animationFrameId = requestAnimationFrame(gameLoop);
  }

  function startCountdown() {
    initAudio();
    setScreen('countdown-screen');
    let count = 3;
    const numEl = getEl('countdown-number');
    if (numEl) numEl.textContent = count;
    beep(440, 100, 'sine', 0.15);

    const interval = setInterval(() => {
      count--;
      if (count > 0) {
        if (numEl) numEl.textContent = count;
        beep(440, 100, 'sine', 0.15);
      } else {
        clearInterval(interval);
        beep(880, 250, 'sine', 0.2);
        startGame();
      }
    }, 750);
  }

  function endGame(isVictory) {
    isPlaying = false;
    isGameOver = true;
    stopArcadeBGM();
    if (gameTimerInterval) clearInterval(gameTimerInterval);
    if (animationFrameId) cancelAnimationFrame(animationFrameId);

    const totalTimeTaken = Math.round((Date.now() - gameStartTime) / 1000);
    const accuracy = totalAttempts > 0 ? Math.round((totalGatesPassed / totalAttempts) * 100) : 100;

    let stars = 1;
    if (score >= 480 && lives >= 2) stars = 3;
    else if (score >= 260) stars = 2;

    safeStorage.setItem('math_racer_stars', stars);

    if (isVictory) {
      playVictorySound();
    } else {
      playCrashSound();
    }

    const badgeEl = getEl('game-over-badge');
    const titleEl = getEl('game-over-title');
    const scoreEl = getEl('final-score');
    const roundsEl = getEl('final-rounds');
    const accuracyEl = getEl('final-accuracy');
    const comboEl = getEl('final-combo');
    const timeEl = getEl('final-time');
    const starsContainer = getEl('stars-container');

    if (badgeEl) badgeEl.textContent = isVictory ? 'GRAND PRIX CHAMPION!' : 'SPEEDWAY TRIAL FINISHED';
    if (titleEl) titleEl.textContent = isVictory ? 'PODIUM FINISH!' : 'NICE DRIVING!';
    if (scoreEl) scoreEl.textContent = String(score).padStart(6, '0');
    if (roundsEl) roundsEl.textContent = `${Math.min(10, currentLapIdx + (isVictory ? 1 : 0))} / 10`;
    if (accuracyEl) accuracyEl.textContent = `${accuracy}%`;
    if (comboEl) comboEl.textContent = `${bestCombo}x`;
    if (timeEl) timeEl.textContent = `${totalTimeTaken}s`;

    if (starsContainer) {
      let starsHtml = '';
      for (let s = 1; s <= 3; s++) {
        const active = s <= stars ? 'star-active' : '';
        starsHtml += `<span class="arcade-star ${active}"><svg viewBox="0 0 24 24"><polygon points="12,2 15.09,8.26 22,9.27 17,14.14 18.18,21.02 12,17.77 5.82,21.02 7,14.14 2,9.27 8.91,8.26"/></svg></span>`;
      }
      starsContainer.innerHTML = starsHtml;
    }

    setScreen('game-over-screen');

    // StuCent Reporting Contract
    if (gameCtx && typeof gameCtx.end === 'function') {
      const targetMax = (gameCtx.config && gameCtx.config.maxPoints) || 100;
      const normalizedScore = Math.min(targetMax, Math.round((score / 800) * targetMax));
      gameCtx.end({
        score: normalizedScore,
        maxScore: targetMax,
        timeTaken: totalTimeTaken,
        success: isVictory || normalizedScore >= 50
      });
    }
  }

  // ==========================================================================
  // 9. CONTROLS & RESIZING
  // ==========================================================================
  function resizeCanvas() {
    if (!canvas) {
      canvas = getEl('game-canvas');
      if (canvas) ctx = canvas.getContext('2d');
    }
    const container = getEl('canvas-viewport');
    if (!container || !canvas) return;

    const rect = container.getBoundingClientRect();
    canvas.width = rect.width || window.innerWidth;
    canvas.height = rect.height || (window.innerHeight - 180);

    targetCarX = getLaneCenterX(currentLane);
    car.x = targetCarX;
    car.y = canvas.height - 110;
  }

  function setupControls() {
    window.addEventListener('resize', resizeCanvas);

    // Keyboard Steering
    window.addEventListener('keydown', (e) => {
      if (!isPlaying || isGameOver) return;

      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        steerToLane(currentLane - 1);
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        steerToLane(currentLane + 1);
      } else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
        steerToLane(1);
      }
    });

    // Touch Controls
    const btnLeft = getEl('btn-left');
    const btnCenter = getEl('btn-center');
    const btnRight = getEl('btn-right');

    if (btnLeft) btnLeft.addEventListener('pointerdown', () => steerToLane(currentLane - 1));
    if (btnCenter) btnCenter.addEventListener('pointerdown', () => steerToLane(1));
    if (btnRight) btnRight.addEventListener('pointerdown', () => steerToLane(currentLane + 1));

    // Tap Lane directly on Canvas
    if (canvas) {
      canvas.addEventListener('pointerdown', (e) => {
        if (!isPlaying || isGameOver) return;
        const rect = canvas.getBoundingClientRect();
        const clientX = e.clientX - rect.left;
        const roadLeft = canvas.width * 0.18;
        const roadWidth = canvas.width * 0.64;
        const laneWidth = roadWidth / 3;

        if (clientX < roadLeft + laneWidth) {
          steerToLane(0);
        } else if (clientX > roadLeft + laneWidth * 2) {
          steerToLane(2);
        } else {
          steerToLane(1);
        }
      });
    }

    // Modal Buttons
    const startBtn = getEl('start-game-btn');
    const howToBtn = getEl('how-to-play-btn');
    const hudRulesBtn = getEl('hud-how-to-play-btn');
    const closeInstBtn = getEl('close-instructions-btn');
    const startFromInstBtn = getEl('start-from-instructions-btn');
    const playAgainBtn = getEl('play-again-btn');
    const soundBtn = getEl('sound-toggle-btn');

    if (startBtn) startBtn.addEventListener('click', startCountdown);
    if (howToBtn) howToBtn.addEventListener('click', () => setScreen('instructions-modal'));
    if (hudRulesBtn) hudRulesBtn.addEventListener('click', () => setScreen('instructions-modal'));
    if (closeInstBtn) closeInstBtn.addEventListener('click', () => setScreen('start-screen'));
    if (startFromInstBtn) startFromInstBtn.addEventListener('click', startCountdown);
    if (playAgainBtn) playAgainBtn.addEventListener('click', startCountdown);

    if (soundBtn) {
      soundBtn.addEventListener('click', () => {
        isMuted = !isMuted;
        safeStorage.setItem('math_games_sound', isMuted ? 'false' : 'true');
        if (isMuted) {
          stopArcadeBGM();
        } else if (isPlaying && !isGameOver) {
          startArcadeBGM();
        }
      });
    }
  }

  // ==========================================================================
  // 10. STUCENT INIT & BOOTSTRAP
  // ==========================================================================
  window.game = window.game || {};
  window.game.init = function (config) {
    window.game.config = config || {};
  };

  function init() {
    canvas = getEl('game-canvas');
    if (canvas) ctx = canvas.getContext('2d');
    resizeCanvas();
    setupControls();
  }

  if (doc.readyState === 'loading') {
    doc.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

})();
