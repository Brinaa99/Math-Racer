/**
 * MATH RACER — SUPERSONIC 2.5D MENTAL ARITHMETIC SPEED TRIAL ENGINE
 */

(() => {
  'use strict';

  // ==========================================================================
  // 1. AUDIO SYNTHESIZER
  // ==========================================================================
  class AudioManager {
    constructor() {
      this.enabled = localStorage.getItem('math_games_sound') !== 'false';
      this.ctx = null;
    }

    init() {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx) this.ctx = new AudioCtx();
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume();
      }
    }

    playTone(freq, type, duration, gainVal = 0.1) {
      if (!this.enabled) return;
      this.init();
      if (!this.ctx) return;
      try {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, this.ctx.currentTime);
        gain.gain.setValueAtTime(gainVal, this.ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.0001, this.ctx.currentTime + duration);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start();
        osc.stop(this.ctx.currentTime + duration);
      } catch (e) {}
    }

    playNitro() {
      if (!this.enabled) return;
      this.init();
      if (!this.ctx) return;
      try {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(200, this.ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(800, this.ctx.currentTime + 0.3);
        gain.gain.setValueAtTime(0.2, this.ctx.currentTime);
        gain.gain.linearRampToValueAtTime(0.001, this.ctx.currentTime + 0.35);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start();
        osc.stop(this.ctx.currentTime + 0.35);
      } catch (e) {}
    }

    playCrash() {
      this.playTone(120, 'sawtooth', 0.35, 0.2);
    }

    playVictory() {
      [523.25, 659.25, 783.99, 1046.50].forEach((f, i) => {
        setTimeout(() => this.playTone(f, 'sine', 0.2, 0.15), i * 80);
      });
    }

    toggle() {
      this.enabled = !this.enabled;
      localStorage.setItem('math_games_sound', this.enabled);
      return this.enabled;
    }
  }

  const audio = new AudioManager();

  // ==========================================================================
  // 2. SPEED TRIAL MATH CHALLENGES
  // ==========================================================================
  const CHALLENGES = [
    { q: "140 + 250 = ?", a: 390, options: [390, 380, 490] },
    { q: "450 - 180 = ?", a: 270, options: [270, 370, 290] },
    { q: "7 × 6 = ?", a: 42, options: [42, 48, 36] },
    { q: "8 × 8 = ?", a: 64, options: [56, 64, 72] },
    { q: "600 + 350 = ?", a: 950, options: [950, 850, 940] },
    { q: "54 ÷ 6 = ?", a: 9, options: [8, 9, 7] },
    { q: "320 + 480 = ?", a: 800, options: [700, 800, 820] },
    { q: "1000 - 450 = ?", a: 550, options: [650, 550, 450] },
    { q: "9 × 8 = ?", a: 72, options: [81, 72, 64] },
    { q: "750 - 320 = ?", a: 430, options: [430, 420, 530] }
  ];

  // ==========================================================================
  // 3. RACER ENGINE
  // ==========================================================================
  class MathRacerGame {
    constructor() {
      this.canvas = document.getElementById('game-canvas');
      this.ctx = this.canvas.getContext('2d');

      this.score = 0;
      this.lives = 3;
      this.timeLeft = 60;
      this.clearedGates = 0;
      this.challengeIndex = 0;
      this.isPlaying = false;

      // Player Car
      this.lane = 1; // 0: Left, 1: Center, 2: Right
      this.playerX = 400;
      this.targetX = 400;
      this.playerY = 480;
      this.nitroTimer = 0;
      this.spinTimer = 0;

      // Speed Gates
      this.gates = [];
      this.gateZ = 0; // 0 (horizon) to 1 (near player)

      this.trackOffset = 0;
      this.particles = [];
      this.floatingTexts = [];

      this.lastTime = 0;
      this.timerInterval = null;

      this.initEvents();
      this.resizeCanvas();
    }

    resizeCanvas() {
      const rect = this.canvas.parentElement ? this.canvas.parentElement.getBoundingClientRect() : { width: 1000, height: 700 };
      const w = Math.max(800, rect.width || 1000);
      const h = Math.max(600, rect.height || 700);
      this.canvas.width = w;
      this.canvas.height = h;
      this.playerY = h * 0.82;
      this.updatePlayerLanePosition();
    }

    updatePlayerLanePosition() {
      const w = this.canvas.width || 1000;
      const h = this.canvas.height || 700;
      const roadLeft = w * 0.08;
      const roadRight = w * 0.92;
      const laneWidth = (roadRight - roadLeft) / 3;
      this.targetX = roadLeft + laneWidth * this.lane + laneWidth / 2;
    }

    initEvents() {
      window.addEventListener('resize', () => this.resizeCanvas());

      // Keyboard
      window.addEventListener('keydown', (e) => {
        if (!this.isPlaying) return;
        if (e.code === 'ArrowLeft' || e.code === 'KeyA') this.steer(-1);
        if (e.code === 'ArrowRight' || e.code === 'KeyD') this.steer(1);
      });

      // Mobile Buttons
      const btnLeft = document.getElementById('btn-left');
      const btnRight = document.getElementById('btn-right');

      if (btnLeft) btnLeft.addEventListener('pointerdown', () => this.steer(-1));
      if (btnRight) btnRight.addEventListener('pointerdown', () => this.steer(1));

      // Start & Restart & Instructions
      const startBtn = document.getElementById('start-game-btn');
      const restartBtn = document.getElementById('play-again-btn');
      const soundBtn = document.getElementById('sound-toggle-btn');
      const howToPlayBtn = document.getElementById('how-to-play-btn');
      const hudHowToPlayBtn = document.getElementById('hud-how-to-play-btn');
      const closeInstBtn = document.getElementById('close-instructions-btn');
      const startFromInstBtn = document.getElementById('start-from-instructions-btn');
      const instModal = document.getElementById('instructions-modal');

      const showInst = () => {
        if (instModal) {
          instModal.classList.remove('hidden');
          instModal.classList.add('active');
        }
      };

      const hideInst = () => {
        if (instModal) {
          instModal.classList.remove('active');
          instModal.classList.add('hidden');
        }
      };

      if (howToPlayBtn) howToPlayBtn.addEventListener('click', showInst);
      if (hudHowToPlayBtn) hudHowToPlayBtn.addEventListener('click', showInst);
      if (closeInstBtn) closeInstBtn.addEventListener('click', hideInst);
      if (startFromInstBtn) {
        startFromInstBtn.addEventListener('click', () => {
          hideInst();
          this.start();
        });
      }

      if (startBtn) startBtn.addEventListener('click', () => this.start());
      if (restartBtn) restartBtn.addEventListener('click', () => this.start());
      if (soundBtn) {
        soundBtn.addEventListener('click', () => {
          const on = audio.toggle();
          const icon = document.getElementById('sound-icon');
          if (icon) icon.textContent = on ? 'Sound: ON' : 'Sound: OFF';
        });
      }
    }

    steer(dir) {
      this.lane = Math.max(0, Math.min(2, this.lane + dir));
      this.updatePlayerLanePosition();
    }

    start() {
      document.getElementById('start-screen').classList.add('hidden');
      document.getElementById('end-screen').classList.add('hidden');
      const instModal = document.getElementById('instructions-modal');
      if (instModal) {
        instModal.classList.remove('active');
        instModal.classList.add('hidden');
      }

      this.score = 0;
      this.lives = 3;
      this.timeLeft = 60;
      this.clearedGates = 0;
      this.challengeIndex = 0;
      this.isPlaying = true;
      this.lane = 1;
      this.playerX = 400;
      this.targetX = 400;
      this.nitroTimer = 0;
      this.spinTimer = 0;

      if (window.NumberlandFeedback) {
        window.NumberlandFeedback.resetCombo();
      }

      this.particles = [];
      this.floatingTexts = [];

      this.updateHUD();
      this.spawnGates();

      const timerEl = document.getElementById('timer-display');
      if (typeof updateTimerWarning === 'function') {
        updateTimerWarning(timerEl, this.timeLeft);
      }

      if (this.timerInterval) clearInterval(this.timerInterval);
      this.timerInterval = setInterval(() => {
        if (!this.isPlaying) return;
        this.timeLeft--;
        if (timerEl) timerEl.textContent = `${this.timeLeft}s`;

        if (typeof updateTimerWarning === 'function') {
          updateTimerWarning(timerEl, this.timeLeft);
        }

        if (this.timeLeft <= 0) {
          this.gameOver(true);
        }
      }, 1000);

      this.lastTime = performance.now();
      requestAnimationFrame((t) => this.loop(t));
    }

    spawnGates() {
      if (this.challengeIndex >= CHALLENGES.length) {
        this.challengeIndex = 0;
      }

      if (this.challengeIndex > 0 && typeof showChallengeTransition === 'function') {
        showChallengeTransition(`SPEED GATE ${this.challengeIndex + 1}/10`, { container: document.getElementById('game-container') });
      }

      const cur = CHALLENGES[this.challengeIndex];
      const qText = document.getElementById('question-text');
      if (qText) qText.textContent = cur.q;

      this.gateZ = 0;
      this.gates = cur.options.map((val, laneIdx) => ({
        val,
        isCorrect: val === cur.a,
        laneIdx
      }));
    }

    addFloatingText(text, x, y, color = '#fff') {
      this.floatingTexts.push({ text, x, y, color, alpha: 1, life: 0.9 });
    }

    addNitroParticles(x, y) {
      for (let i = 0; i < 20; i++) {
        const angle = Math.PI / 2 + (Math.random() - 0.5) * 0.8;
        const speed = Math.random() * 200 + 100;
        this.particles.push({
          x: x + (Math.random() - 0.5) * 20,
          y: y + 25,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          size: Math.random() * 6 + 3,
          color: ['#f97316', '#fbbf24', '#38bdf8'][Math.floor(Math.random() * 3)],
          alpha: 1,
          life: 0.5
        });
      }
    }

    updateHUD() {
      const scoreEl = document.getElementById('score-display');
      const gateEl = document.getElementById('gate-display');
      const livesContainer = document.getElementById('lives-container');

      if (scoreEl && typeof animateScore !== 'function') scoreEl.textContent = this.score;
      if (gateEl) gateEl.textContent = `${this.clearedGates}/10`;
      if (livesContainer) {
        const hearts = livesContainer.querySelectorAll('.heart');
        if (hearts.length === 3) {
          hearts.forEach((h, idx) => {
            if (idx < this.lives) {
              h.classList.remove('lost');
            } else {
              h.classList.add('lost');
            }
          });
        } else {
          livesContainer.innerHTML = '<span class="heart">❤️</span>'.repeat(Math.max(0, this.lives)) + '<span class="heart lost">❤️</span>'.repeat(Math.max(0, 3 - this.lives));
        }
      }
    }

    gameOver(timeOut = false) {
      this.isPlaying = false;
      if (this.timerInterval) clearInterval(this.timerInterval);

      if (typeof updateTimerWarning === 'function') {
        updateTimerWarning(document.getElementById('timer-display'), 60);
      }

      let stars = 1;
      if (this.score >= 600) stars = 2;
      if (this.score >= 900 && this.lives >= 2) stars = 3;

      if (typeof playGameSound === 'function') {
        playGameSound(stars >= 1 ? 'victory' : 'gameover');
      } else {
        audio.playVictory();
      }

      // Save to Numberland Profile & localStorage
      if (window.NumberlandProfile) {
        window.NumberlandProfile.recordGameResult('racer', this.score, stars, Math.max(0, 60 - this.timeLeft));
      } else {
        localStorage.setItem('math_racer_highscore', Math.max(this.score, parseInt(localStorage.getItem('math_racer_highscore') || '0', 10)));
        localStorage.setItem('math_racer_stars', Math.max(stars, parseInt(localStorage.getItem('math_racer_stars') || '0', 10)));
      }

      document.getElementById('final-score-val').textContent = this.score;
      document.getElementById('final-gates-val').textContent = `${this.clearedGates} / 10`;
      document.getElementById('final-lives-val').textContent = '❤️'.repeat(Math.max(0, this.lives)) || '💔';
      document.getElementById('final-time-val').textContent = `${Math.max(0, this.timeLeft)}s`;

      const slots = document.querySelectorAll('#end-screen .star-slot');
      slots.forEach((slot, i) => {
        slot.classList.remove('earned');
        if (i < stars) {
          setTimeout(() => slot.classList.add('earned'), 300 + i * 250);
        }
      });

      document.getElementById('end-screen').classList.remove('hidden');
    }

    update(dt) {
      // Smooth steering
      this.playerX += (this.targetX - this.playerX) * 12 * dt;

      // Track scroll speed
      const baseSpeed = this.nitroTimer > 0 ? 1.4 : 0.8;
      this.trackOffset += baseSpeed * 400 * dt;
      if (this.nitroTimer > 0) {
        this.nitroTimer -= dt;
        this.addNitroParticles(this.playerX, this.playerY);
      }
      if (this.spinTimer > 0) {
        this.spinTimer -= dt;
      }

      // Approach Speed Gates
      this.gateZ += baseSpeed * 0.45 * dt;

      // Gate passing check
      if (this.gateZ >= 0.95 && this.gateZ < 1.1) {
        const hitGate = this.gates[this.lane];
        if (hitGate) {
          const container = document.getElementById('game-container');
          const targetX = (this.playerX / 800) * (container ? container.clientWidth : 800);
          const targetY = 320;

          if (hitGate.isCorrect) {
            audio.playNitro();
            this.nitroTimer = 1.2;
            const prevScore = this.score;
            this.score += 100;
            this.clearedGates++;

            if (typeof showCorrectFeedback === 'function') {
              showCorrectFeedback({
                points: 100,
                message: 'NITRO BOOST! ⚡',
                container: container,
                x: targetX,
                y: targetY
              });
            } else {
              this.addFloatingText('+100 NITRO BOOST!', this.playerX, this.playerY - 40, '#f97316');
            }

            if (typeof animateScore === 'function') {
              animateScore(document.getElementById('score-display'), prevScore, this.score, 350);
            }

            this.challengeIndex++;
            this.updateHUD();

            if (this.clearedGates >= 10) {
              setTimeout(() => this.gameOver(false), 600);
            }
          } else {
            audio.playCrash();
            this.spinTimer = 0.8;
            const hearts = document.querySelectorAll('#lives-container .heart');
            const lostHeart = hearts[this.lives - 1] || null;

            this.lives--;

            if (typeof showWrongFeedback === 'function') {
              showWrongFeedback({
                message: 'CRASH! 💔',
                container: container,
                heartEl: lostHeart,
                x: targetX,
                y: targetY
              });
            } else {
              this.addFloatingText('CRASH!', this.playerX, this.playerY - 40, '#fb7185');
            }

            this.updateHUD();

            if (this.lives <= 0) {
              this.gameOver(false);
            }
          }
          this.gates = []; // Clear gate so it doesn't trigger repeatedly
        }
      }

      if (this.gateZ >= 1.2 && this.isPlaying) {
        this.spawnGates();
      }

      // Update particles
      this.particles.forEach(p => {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.life -= dt;
        p.alpha = Math.max(0, p.life / 0.5);
      });
      this.particles = this.particles.filter(p => p.life > 0);

      // Update floating texts
      this.floatingTexts.forEach(ft => {
        ft.y -= 40 * dt;
        ft.life -= dt;
        ft.alpha = Math.max(0, ft.life / 0.9);
      });
      this.floatingTexts = this.floatingTexts.filter(ft => ft.life > 0);
    }

    render() {
      const cw = this.canvas.width;
      const ch = this.canvas.height;
      this.ctx.clearRect(0, 0, cw, ch);

      const horizonY = ch * 0.28;
      const bottomY = ch;

      // 1. Night Racing Circuit Sky with Stadium Floodlights
      const skyGrad = this.ctx.createLinearGradient(0, 0, 0, horizonY);
      skyGrad.addColorStop(0, '#040714');
      skyGrad.addColorStop(0.5, '#0b1329');
      skyGrad.addColorStop(1, '#1e1b4b');
      this.ctx.fillStyle = skyGrad;
      this.ctx.fillRect(0, 0, cw, horizonY);

      // Stadium Floodlight Towers with Lens Flare
      for (let i = 0; i < 4; i++) {
        const lx = cw * 0.12 + i * (cw * 0.26);
        this.ctx.save();
        // Light Beam Flare
        const flareGrad = this.ctx.createRadialGradient(lx, horizonY - 45, 4, lx, horizonY - 45, 75);
        flareGrad.addColorStop(0, '#ffffff');
        flareGrad.addColorStop(0.3, 'rgba(56, 189, 248, 0.45)');
        flareGrad.addColorStop(1, 'rgba(0,0,0,0)');
        this.ctx.fillStyle = flareGrad;
        this.ctx.beginPath();
        this.ctx.arc(lx, horizonY - 45, 75, 0, Math.PI * 2);
        this.ctx.fill();

        // Tower Frame
        this.ctx.strokeStyle = '#475569';
        this.ctx.lineWidth = 3;
        this.ctx.beginPath();
        this.ctx.moveTo(lx, horizonY);
        this.ctx.lineTo(lx, horizonY - 50);
        this.ctx.stroke();
        this.ctx.restore();
      }

      // Grandstand Crowd Silhouette
      this.ctx.fillStyle = '#090d16';
      this.ctx.fillRect(0, horizonY - 18, cw, 18);

      // 2. Realistic Textured Asphalt Track
      const roadTopLeft = cw * 0.4;
      const roadTopRight = cw * 0.6;
      const roadBottomLeft = cw * 0.06;
      const roadBottomRight = cw * 0.94;

      const roadGrad = this.ctx.createLinearGradient(0, horizonY, 0, bottomY);
      roadGrad.addColorStop(0, '#1e293b');
      roadGrad.addColorStop(0.4, '#0f172a');
      roadGrad.addColorStop(1, '#020617');
      this.ctx.fillStyle = roadGrad;
      this.ctx.beginPath();
      this.ctx.moveTo(roadTopLeft, horizonY);
      this.ctx.lineTo(roadTopRight, horizonY);
      this.ctx.lineTo(roadBottomRight, bottomY);
      this.ctx.lineTo(roadBottomLeft, bottomY);
      this.ctx.closePath();
      this.ctx.fill();

      // 3. Banked Red & White Apex Rumble Kerbs
      const curbSegments = 16;
      for (let i = 0; i < curbSegments; i++) {
        const z1 = i / curbSegments;
        const z2 = (i + 1) / curbSegments;
        const y1 = horizonY + (bottomY - horizonY) * (z1 * z1);
        const y2 = horizonY + (bottomY - horizonY) * (z2 * z2);

        const leftX1 = roadTopLeft + (roadBottomLeft - roadTopLeft) * z1;
        const leftX2 = roadTopLeft + (roadBottomLeft - roadTopLeft) * z2;
        const rightX1 = roadTopRight + (roadBottomRight - roadTopRight) * z1;
        const rightX2 = roadTopRight + (roadBottomRight - roadTopRight) * z2;

        const isRed = (i + Math.floor(this.trackOffset / 25)) % 2 === 0;
        this.ctx.fillStyle = isRed ? '#ef4444' : '#f8fafc';

        // Left Kerb with 3D Bevel
        this.ctx.beginPath();
        this.ctx.moveTo(leftX1, y1);
        this.ctx.lineTo(leftX2, y2);
        this.ctx.lineTo(leftX2 - 20 * z2, y2);
        this.ctx.lineTo(leftX1 - 20 * z1, y1);
        this.ctx.closePath();
        this.ctx.fill();

        // Right Kerb
        this.ctx.beginPath();
        this.ctx.moveTo(rightX1, y1);
        this.ctx.lineTo(rightX2, y2);
        this.ctx.lineTo(rightX2 + 20 * z2, y2);
        this.ctx.lineTo(rightX1 + 20 * z1, y1);
        this.ctx.closePath();
        this.ctx.fill();
      }

      // 4. White Center Lane Dashes (2 Dividers for 3 Lanes)
      this.ctx.strokeStyle = '#ffffff';
      for (let i = 0; i < 12; i++) {
        const z = ((i * 35 + this.trackOffset) % 400) / 400;
        const y = horizonY + (bottomY - horizonY) * (z * z);
        const curLeft = roadTopLeft + (roadBottomLeft - roadTopLeft) * z;
        const curRight = roadTopRight + (roadBottomRight - roadTopRight) * z;
        const curWidth = curRight - curLeft;

        const lane1X = curLeft + curWidth * 0.33;
        const lane2X = curLeft + curWidth * 0.66;

        this.ctx.lineWidth = Math.max(1.5, 4 * z);
        this.ctx.strokeRect(lane1X - 2, y, 4, 18 * z);
        this.ctx.strokeRect(lane2X - 2, y, 4, 18 * z);
      }

      // 5. Overhead Formula 1 Speed Gantry Bridge & Gates
      if (this.gateZ > 0 && this.gateZ < 1.2) {
        const gz = this.gateZ * this.gateZ;
        const gateY = horizonY + (bottomY - horizonY) * gz;
        const roadLeft = roadTopLeft + (roadBottomLeft - roadTopLeft) * this.gateZ;
        const roadRight = roadTopRight + (roadBottomRight - roadTopRight) * this.gateZ;
        const roadWidth = roadRight - roadLeft;
        const laneWidth = roadWidth / 3;

        // Overhead Bridge Truss
        this.ctx.save();
        this.ctx.strokeStyle = '#64748b';
        this.ctx.lineWidth = Math.max(2, 6 * this.gateZ);
        this.ctx.beginPath();
        this.ctx.moveTo(roadLeft - 20 * this.gateZ, gateY);
        this.ctx.lineTo(roadLeft - 20 * this.gateZ, gateY - 50 * this.gateZ);
        this.ctx.lineTo(roadRight + 20 * this.gateZ, gateY - 50 * this.gateZ);
        this.ctx.lineTo(roadRight + 20 * this.gateZ, gateY);
        this.ctx.stroke();
        this.ctx.restore();

        this.gates.forEach((gate, laneIdx) => {
          const gx = roadLeft + laneWidth * laneIdx + laneWidth / 2;
          const gateScale = Math.max(0.2, this.gateZ);

          this.ctx.save();
          this.ctx.translate(gx, gateY - 32 * gateScale);

          // LED Digital Display Panel
          this.ctx.fillStyle = 'rgba(15, 23, 42, 0.96)';
          this.ctx.strokeStyle = '#f97316';
          this.ctx.lineWidth = 4 * gateScale;
          this.ctx.shadowColor = '#f97316';
          this.ctx.shadowBlur = 16 * gateScale;

          const gw = 100 * gateScale;
          const gh = 65 * gateScale;
          this.ctx.beginPath();
          this.ctx.roundRect(-gw / 2, -gh / 2, gw, gh, 8 * gateScale);
          this.ctx.fill();
          this.ctx.stroke();

          // Crisp Number
          this.ctx.font = `900 ${Math.floor(28 * gateScale)}px "Outfit", "Fredoka", sans-serif`;
          this.ctx.fillStyle = '#ffffff';
          this.ctx.textAlign = 'center';
          this.ctx.textBaseline = 'middle';
          this.ctx.fillText(gate.val, 0, 0);

          this.ctx.restore();
        });
      }

      // 6. Draw Realistic Formula / Supercar Racer
      this.ctx.save();
      this.ctx.translate(this.playerX, this.playerY);

      if (this.spinTimer > 0) {
        this.ctx.rotate(this.spinTimer * 15);
      }

      // Realistic Ground Shadow with Contact Occlusion
      this.ctx.fillStyle = 'rgba(0, 0, 0, 0.65)';
      this.ctx.beginPath();
      this.ctx.ellipse(0, 26, 44, 16, 0, 0, Math.PI * 2);
      this.ctx.fill();

      // Aerodynamic Sports Supercar Body with Metallic Gradient
      const carGrad = this.ctx.createLinearGradient(-35, -30, 35, 30);
      carGrad.addColorStop(0, '#f97316');
      carGrad.addColorStop(0.5, '#ea580c');
      carGrad.addColorStop(1, '#c2410c');
      this.ctx.fillStyle = carGrad;
      this.ctx.beginPath();
      this.ctx.roundRect(-36, -28, 72, 54, 12);
      this.ctx.fill();

      // Front Splitter & Carbon Fiber Accents
      this.ctx.fillStyle = '#0f172a';
      this.ctx.fillRect(-38, -32, 76, 6);

      // Glass Cockpit Windshield with Sky Glint
      const glassGrad = this.ctx.createLinearGradient(-26, -22, 26, -2);
      glassGrad.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
      glassGrad.addColorStop(0.4, 'rgba(56, 189, 248, 0.9)');
      glassGrad.addColorStop(1, 'rgba(15, 23, 42, 0.95)');
      this.ctx.fillStyle = glassGrad;
      this.ctx.beginPath();
      this.ctx.roundRect(-26, -22, 52, 20, 6);
      this.ctx.fill();

      // Rear Spoiler & LED Tail Lights
      this.ctx.fillStyle = '#0f172a';
      this.ctx.fillRect(-40, 20, 80, 8);
      this.ctx.fillStyle = '#ef4444';
      this.ctx.fillRect(-34, 22, 14, 5);
      this.ctx.fillRect(20, 22, 14, 5);

      // Twin Exhaust Nitro Flames if Active
      if (this.nitroTimer > 0) {
        const flameH = 26 + Math.random() * 16;
        const nitroGrad = this.ctx.createLinearGradient(0, 28, 0, 28 + flameH);
        nitroGrad.addColorStop(0, '#ffffff');
        nitroGrad.addColorStop(0.3, '#38bdf8');
        nitroGrad.addColorStop(1, 'rgba(249, 115, 22, 0)');
        this.ctx.fillStyle = nitroGrad;

        // Left Flame
        this.ctx.beginPath();
        this.ctx.moveTo(-20, 28);
        this.ctx.lineTo(-12, 28);
        this.ctx.lineTo(-16, 28 + flameH);
        this.ctx.closePath();
        this.ctx.fill();

        // Right Flame
        this.ctx.beginPath();
        this.ctx.moveTo(12, 28);
        this.ctx.lineTo(20, 28);
        this.ctx.lineTo(16, 28 + flameH);
        this.ctx.closePath();
        this.ctx.fill();
      }

      this.ctx.restore();

      // 7. Particles & Floating Texts
      this.particles.forEach(p => {
        this.ctx.save();
        this.ctx.globalAlpha = p.alpha;
        this.ctx.fillStyle = p.color;
        this.ctx.beginPath();
        this.ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        this.ctx.fill();
        this.ctx.restore();
      });

      this.floatingTexts.forEach(ft => {
        this.ctx.save();
        this.ctx.globalAlpha = ft.alpha;
        this.ctx.font = '900 24px "Outfit", "Fredoka", sans-serif';
        this.ctx.fillStyle = ft.color;
        this.ctx.textAlign = 'center';
        this.ctx.shadowColor = 'rgba(0, 0, 0, 0.95)';
        this.ctx.shadowBlur = 8;
        this.ctx.fillText(ft.text, ft.x, ft.y);
        this.ctx.restore();
      });
    }

    loop(timestamp) {
      const dt = Math.min((timestamp - this.lastTime) / 1000, 0.1);
      this.lastTime = timestamp;

      if (this.isPlaying) {
        this.update(dt);
      }
      this.render();

      requestAnimationFrame((t) => this.loop(t));
    }
  }

  window.addEventListener('DOMContentLoaded', () => {
    new MathRacerGame();
  });

})();
