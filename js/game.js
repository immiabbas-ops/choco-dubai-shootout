/**
 * Core game state machine — scoring, timer, difficulty, celebrations.
 */
const Game = (() => {
  'use strict';

  const GOAL_TARGET = 15;
  const GAME_DURATION = 60;
  const DIFFICULTY_INTERVAL = 3;

  const STATE = {
    IDLE: 'idle',
    AIMING: 'aiming',
    FLYING: 'flying',
    GOAL: 'goal',
    SAVE: 'save',
    WIN: 'win',
    LOSE: 'lose'
  };

  let state = STATE.IDLE;
  let goals = 0;
  let saves = 0;
  let timeLeft = GAME_DURATION;
  let timerInterval = null;
  let difficultyTier = 0;

  let canvas = null;
  let ball = null;
  let goalkeeper = null;
  let layout = null;

  // Drag state
  let dragStart = null;
  let dragCurrent = null;

  // Animation timers
  let celebrationTimer = 0;
  let saveTimer = 0;
  let netRipple = 0;
  let lastTimestamp = 0;
  let animTime = 0;

  // Difficulty parameters
  const DIFFICULTY = {
    baseKeeperSpeed: 110,
    keeperSpeedInc: 35,
    baseGoalWidthPct: 0.38,
    goalWidthShrink: 0.035,
    baseBallPower: 1.0,
    ballPowerInc: 0.12
  };

  /** Compute layout zones — calibrated to stadium creative */
  function computeLayout(w, h) {
    return LayoutConfig.compute(w, h, getGoalWidthScale(), ProductStore.getSelectedAspect());
  }

  function getGoalWidthScale() {
    return Math.max(0.5, 1 - difficultyTier * 0.08);
  }

  function getKeeperSpeed() {
    return DIFFICULTY.baseKeeperSpeed + difficultyTier * DIFFICULTY.keeperSpeedInc;
  }

  function getBallPower() {
    return DIFFICULTY.baseBallPower + difficultyTier * DIFFICULTY.ballPowerInc;
  }

  function updateDifficulty() {
    difficultyTier = Math.floor(goals / DIFFICULTY_INTERVAL);
    layout = computeLayout(Renderer.width, Renderer.height);
    if (goalkeeper) {
      Goalkeeper.updateSize(goalkeeper, layout);
      Goalkeeper.setSpeed(goalkeeper, getKeeperSpeed());
    }
  }

  /** Initialize game objects */
  function initGameElements() {
    layout = computeLayout(Renderer.width, Renderer.height);
    ball = Physics.createBall(layout.ballStart.x, layout.ballStart.y, layout.ballRadius);
    goalkeeper = Goalkeeper.create(layout);
    Goalkeeper.setSpeed(goalkeeper, getKeeperSpeed());
  }

  /** Start the match */
  function start() {
    goals = 0;
    saves = 0;
    timeLeft = GAME_DURATION;
    difficultyTier = 0;
    state = STATE.IDLE;
    celebrationTimer = 0;
    saveTimer = 0;
    netRipple = 0;

    initGameElements();
    updateHUD();
    startTimer();

    document.getElementById('start-screen').classList.add('hidden');
    document.getElementById('win-screen').classList.add('hidden');
    document.getElementById('lose-screen').classList.add('hidden');
    document.getElementById('claim-screen').classList.add('hidden');
    document.getElementById('claim-success-screen').classList.add('hidden');
    document.getElementById('goal-celebration').classList.add('hidden');
    document.getElementById('save-flash').classList.add('hidden');
  }

  function startTimer() {
    stopTimer();
    timerInterval = setInterval(() => {
      if (state === STATE.WIN || state === STATE.LOSE) return;
      timeLeft--;
      updateHUD();
      if (timeLeft <= 0) {
        timeLeft = 0;
        endGame(goals >= GOAL_TARGET);
      }
    }, 1000);
  }

  function stopTimer() {
    if (timerInterval) {
      clearInterval(timerInterval);
      timerInterval = null;
    }
  }

  function updateHUD() {
    document.getElementById('goals-display').textContent = goals + ' / ' + GOAL_TARGET;
    document.getElementById('saves-display').textContent = saves;
    const timerEl = document.getElementById('timer-display');
    timerEl.textContent = timeLeft;
    timerEl.classList.toggle('timer-warning', timeLeft <= 10 && timeLeft > 0);
  }

  function endGame(won) {
    stopTimer();
    state = won ? STATE.WIN : STATE.LOSE;

    if (won) {
      const product = ProductStore.getSelected();
      UI.updateWinScreen(product);
      document.getElementById('win-stats').textContent =
        goals + ' goals · ' + saves + ' saves blocked';
      document.getElementById('win-screen').classList.remove('hidden');
    } else {
      document.getElementById('lose-stats').textContent =
        goals + ' / ' + GOAL_TARGET + ' goals scored · ' + saves + ' saves';
      document.getElementById('lose-screen').classList.remove('hidden');
    }
  }

  /** Handle pointer down on ball */
  function onPointerDown(x, y) {
    if (state !== STATE.IDLE && state !== STATE.AIMING) return false;

    const r = Physics.getRadius(ball);
    const dx = x - ball.x;
    const dy = y - ball.y;
    if (dx * dx + dy * dy > (r + 30) * (r + 30)) return false;

    dragStart = { x, y };
    dragCurrent = { x, y };
    state = STATE.AIMING;
    return true;
  }

  /** Handle pointer move while aiming */
  function onPointerMove(x, y) {
    if (state !== STATE.AIMING) return;
    dragCurrent = { x, y };
  }

  /** Handle pointer up — launch shot (drag or click) */
  function onPointerUp() {
    if (state !== STATE.AIMING || !dragStart || !dragCurrent) return;

    let dragDx = dragCurrent.x - dragStart.x;
    let dragDy = dragCurrent.y - dragStart.y;

    // Click-to-shoot: tap without drag fires straight at goal center
    const dragLen = Math.sqrt(dragDx * dragDx + dragDy * dragDy);
    if (dragLen < 8) {
      dragDx = 0;
      dragDy = 80; // pull-back vector pointing down → shoots upward
    }

    const launched = Physics.launch(ball, dragDx, dragDy, getBallPower());

    dragStart = null;
    dragCurrent = null;

    if (launched) {
      state = STATE.FLYING;
    } else {
      state = STATE.IDLE;
    }
  }

  /** Main update loop (called each frame) */
  function update(dt) {
    if (!ball || !goalkeeper || !layout) return;

    switch (state) {
      case STATE.IDLE:
      case STATE.AIMING:
        Goalkeeper.updatePatrol(goalkeeper, dt);
        break;

      case STATE.FLYING: {
        Goalkeeper.updatePatrol(goalkeeper, dt);
        Physics.update(ball, dt, layout.physics);

        const radius = Physics.getRadius(ball);
        const hitbox = Goalkeeper.getHitbox(goalkeeper);

        // Keeper collision check
        if (Physics.circleRectCollision(ball.x, ball.y, radius, hitbox.x, hitbox.y, hitbox.width, hitbox.height)) {
          triggerSave();
          break;
        }

        // Ball passed goal line
        if (Physics.passedGoalLine(ball, layout.goalZone.lineY)) {
          const inGoalX = ball.x >= layout.goalZone.x && ball.x <= layout.goalZone.x + layout.goalZone.width;
          if (inGoalX) {
            triggerGoal();
          } else {
            triggerMiss();
          }
        }

        // Ball off screen
        if (ball.y < -50 || ball.x < -50 || ball.x > Renderer.width + 50) {
          triggerMiss();
        }
        break;
      }

      case STATE.GOAL:
        celebrationTimer -= dt;
        netRipple += dt * 2;
        if (celebrationTimer <= 0) {
          resetBall();
          if (goals >= GOAL_TARGET) {
            endGame(true);
          } else {
            state = STATE.IDLE;
          }
        }
        break;

      case STATE.SAVE:
        saveTimer -= dt;
        Goalkeeper.updateDive(goalkeeper, dt);
        if (saveTimer <= 0) {
          Goalkeeper.resetAfterSave(goalkeeper);
          resetBall();
          state = STATE.IDLE;
        }
        break;
    }
  }

  function triggerGoal() {
    state = STATE.GOAL;
    goals++;
    celebrationTimer = 1.4;
    netRipple = 0;
    ball.active = false;
    updateDifficulty();
    updateHUD();

    // Celebration UI
    const celeb = document.getElementById('goal-celebration');
    celeb.classList.remove('hidden');
    spawnConfetti();

    const crowd = document.getElementById('crowd-layer');
    crowd.classList.remove('cheering');
    void crowd.offsetWidth;
    crowd.classList.add('cheering');

    setTimeout(() => celeb.classList.add('hidden'), 1400);
  }

  function triggerSave() {
    state = STATE.SAVE;
    saves++;
    saveTimer = 1.2;
    ball.active = false;
    Goalkeeper.dive(goalkeeper, ball.x);
    updateHUD();

    const flash = document.getElementById('save-flash');
    flash.classList.remove('hidden');
    setTimeout(() => flash.classList.add('hidden'), 900);
  }

  function triggerMiss() {
    ball.active = false;
    resetBall();
    state = STATE.IDLE;
  }

  function resetBall() {
    Physics.reset(ball, layout.ballStart.x, layout.ballStart.y);
  }

  /** Spawn confetti particles for goal celebration */
  function spawnConfetti() {
    const container = document.getElementById('confetti-container');
    container.innerHTML = '';
    const colors = ['#ffe566', '#ff6b6b', '#4ecdc4', '#fff', '#f5a623', '#a29bfe'];

    for (let i = 0; i < 40; i++) {
      const el = document.createElement('div');
      el.className = 'confetti';
      el.style.left = Math.random() * 100 + '%';
      el.style.background = colors[Math.floor(Math.random() * colors.length)];
      el.style.animationDuration = (1.5 + Math.random() * 2) + 's';
      el.style.animationDelay = Math.random() * 0.5 + 's';
      el.style.width = (6 + Math.random() * 8) + 'px';
      el.style.height = (6 + Math.random() * 8) + 'px';
      el.style.borderRadius = Math.random() > 0.5 ? '50%' : '2px';
      container.appendChild(el);
    }
  }

  /** Render current frame */
  function render() {
    Renderer.clear();

    if (state === STATE.AIMING && dragStart && dragCurrent) {
      const dx = dragCurrent.x - dragStart.x;
      const dy = dragCurrent.y - dragStart.y;
      Renderer.drawAimGuide(ball.x, ball.y, dx, dy, ball.radius);
    }

    // Goal zone guide hidden for clean visuals

    Renderer.drawGoalkeeper(goalkeeper, animTime);

    if (ball) {
      Renderer.drawBall(ball, animTime, layout.physics.startY + layout.ballRadius * 0.35);
    }

    if (state === STATE.GOAL && netRipple < 1) {
      Renderer.drawNetRipple(layout.goalZone.centerX, layout.goalZone.y + layout.goalZone.height / 2, netRipple);
    }
  }

  /** Game loop entry */
  function gameLoop(timestamp) {
    if (!lastTimestamp) lastTimestamp = timestamp;
    const dt = Math.min((timestamp - lastTimestamp) / 1000, 0.033);
    lastTimestamp = timestamp;

    if (state !== STATE.WIN && state !== STATE.LOSE) {
      animTime += dt;
      update(dt);
      render();
    }

    requestAnimationFrame(gameLoop);
  }

  function setup(canvasEl) {
    canvas = canvasEl;
    Renderer.init(canvas);

    const resize = () => {
      const wrapper = document.getElementById('game-wrapper');
      const w = wrapper.clientWidth;
      const h = wrapper.clientHeight;
      Renderer.resize(canvas, w, h);
      if (ball) {
        layout = computeLayout(w, h);
        if (state === STATE.IDLE || state === STATE.AIMING) {
          Physics.reset(ball, layout.ballStart.x, layout.ballStart.y);
        }
        if (goalkeeper) {
          Goalkeeper.updateSize(goalkeeper, layout);
        }
      }
    };

    resize();
    window.addEventListener('resize', resize);

    Renderer.loadAssets(() => {
      initGameElements();
      requestAnimationFrame(gameLoop);
    });
  }

  return {
    setup, start,
    onPointerDown, onPointerMove, onPointerUp,
    getStats() { return { goals, saves }; },
    get state() { return state; },
    STATE
  };
})();
