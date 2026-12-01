(() => {
  "use strict";

  const canvas = document.querySelector("#level3Canvas");
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D is not supported in this browser.");

  const WIDTH = 960;
  const HEIGHT = 540;
  const WORLD_WIDTH = 5000;
  const ARENA_START = 3980;
  const GROUND = 450;
  const MAX_HEALTH = 5;
  const TOTAL_COINS = 18;
  const TOTAL_DIAMONDS = 8;
  const MAX_BOSS_HEALTH = 3;
  const GRAVITY = 1900;
  const MOVE_SPEED = 285;
  const JUMP_SPEED = 760;

  const palette = Object.freeze({
    ink: "#18354a",
    deep: "#10293a",
    paper: "#fff7dd",
    rock: "#263844",
    rockLight: "#3f5660",
    earth: "#76513d",
    wood: "#b97845",
    woodLight: "#f0b566",
    gold: "#ffd05a",
    diamond: "#62d7ee",
    diamondLight: "#d7faff",
    berry: "#c93d63",
    teal: "#147d7e",
    cow: "#f7f3e7",
    cowLight: "#ffffff",
    bossSkin: "#8b5a3c",
    bossSkinLight: "#b87745",
    jacket: "#66737d",
    jacketLight: "#d8e0e2",
  });

  const characters = Object.freeze({
    puss: {
      name: "Кот в сапогах",
      resultVerb: "собрал",
      description: "Отважно держит шляпу и готовит штангу.",
      fur: "#ee8b3f", light: "#ffc06a", outfit: "#147d7e", accent: "#5b315d", type: "cat", accessory: "hat",
    },
    noir: {
      name: "Чёрная кошка",
      resultVerb: "собрала",
      description: "Бесшумно приседает перед точным прыжком.",
      fur: "#25343e", light: "#4d616b", outfit: "#c93d63", accent: "#f3bd4f", type: "cat", accessory: "scarf",
    },
    dog: {
      name: "Серая собачка",
      resultVerb: "собрала",
      description: "Весело машет хвостом и не боится высоты.",
      fur: "#88949d", light: "#c1c9c8", outfit: "#d58b3d", accent: "#147d7e", type: "dog", accessory: "collar",
    },
    kitten: {
      name: "Белый котёнок",
      resultVerb: "собрал",
      description: "Собирается с духом и пружинисто подпрыгивает.",
      fur: "#f7f3e7", light: "#ffffff", outfit: "#4f9db1", accent: "#c93d63", type: "cat", accessory: "bow",
    },
  });

  const staticPlatforms = Object.freeze([
    { x: 0, y: 430, w: 520, tone: 0 },
    { x: 800, y: 380, w: 330, tone: 1 },
    { x: 1240, y: 445, w: 370, tone: 2 },
    { x: 1910, y: 340, w: 330, tone: 0 },
    { x: 2400, y: 410, w: 300, tone: 1 },
    { x: 3030, y: 330, w: 340, tone: 2 },
    { x: 3480, y: 390, w: 380, tone: 0 },
    { x: 3980, y: 450, w: 1020, tone: 1 },
  ]);

  const ropeBlueprints = Object.freeze([
    { id: "r1", x: 650, top: 88, length: 270, phase: 0.2 },
    { id: "r2", x: 1760, top: 78, length: 270, phase: 1.7 },
    { id: "r3", x: 2865, top: 72, length: 270, phase: 3.1 },
  ]);

  const checkpointBlueprints = Object.freeze([
    { threshold: 0, x: 105, y: 372 },
    { threshold: 805, x: 830, y: 322 },
    { threshold: 1915, x: 1940, y: 282 },
    { threshold: 3035, x: 3060, y: 272 },
    { threshold: 3990, x: 4025, y: 392 },
  ]);

  const coinBlueprints = Object.freeze([
    [170, 376], [315, 350], [475, 365],
    [825, 325], [960, 300], [1090, 330],
    [1320, 385], [1480, 370],
    [1945, 280], [2070, 255], [2200, 285],
    [2430, 350], [2600, 335],
    [3060, 270], [3215, 245],
    [3510, 330], [3680, 315], [4030, 388],
  ]);

  const diamondBlueprints = Object.freeze([
    [420, 330], [650, 300], [1010, 270], [1540, 365],
    [1760, 290], [2530, 315], [2865, 285], [3585, 285],
  ]);

  const enemyBlueprints = Object.freeze([
    { x: 330, ground: 430, min: 270, max: 470, dir: -1 },
    { x: 920, ground: 380, min: 830, max: 1080, dir: 1 },
    { x: 1430, ground: 445, min: 1320, max: 1570, dir: -1 },
    { x: 2030, ground: 340, min: 1940, max: 2200, dir: 1 },
    { x: 2500, ground: 410, min: 2430, max: 2660, dir: -1 },
    { x: 3130, ground: 330, min: 3060, max: 3290, dir: 1 },
    { x: 3600, ground: 390, min: 3510, max: 3770, dir: -1 },
  ]);

  const ui = {
    health: document.querySelector("#level3Health"),
    coins: document.querySelector("#level3Coins"),
    diamonds: document.querySelector("#level3Diamonds"),
    bossHud: document.querySelector("#mineBossHud"),
    bossState: document.querySelector("#mineBossState"),
    bossTrack: document.querySelector(".mine-boss-track"),
    bossBar: document.querySelector("#mineBossBar"),
    message: document.querySelector("#level3Message"),
    chooser: document.querySelector("#characterSelect3"),
    selectedName: document.querySelector("#selectedCharacterName3"),
    selectedDescription: document.querySelector("#selectedCharacterDescription3"),
    selectedHeader: document.querySelector("#selectedHeroHeader3"),
    startButton: document.querySelector("#level3StartButton"),
    chooseButton: document.querySelector("#chooseCharacterButton3"),
    result: document.querySelector("#level3ResultCurtain"),
    resultEyebrow: document.querySelector("#level3ResultEyebrow"),
    resultTitle: document.querySelector("#level3ResultTitle"),
    resultText: document.querySelector("#level3ResultText"),
    planeTeaser: document.querySelector("#planeTeaser"),
    restartButton: document.querySelector("#level3RestartButton"),
    chooseAgainButton: document.querySelector("#chooseAgainButton3"),
    pauseBadge: document.querySelector("#level3PauseBadge"),
  };

  const controls = { keys: new Set(), touch: { left: false, right: false } };
  let selectedCharacter = readSavedCharacter();
  let attackSerial = 0;
  let audioContext = null;
  let lastFrame = performance.now();
  let game = createGame("choosing");

  function readSavedCharacter() {
    try {
      const saved = localStorage.getItem("puss-gear-character");
      if (saved && characters[saved]) return saved;
    } catch { /* Local storage can be unavailable. */ }
    return "puss";
  }

  function saveCharacter(id) {
    try { localStorage.setItem("puss-gear-character", id); } catch { /* Session selection still works. */ }
  }

  function createPlayer() {
    return {
      x: 105, y: 372, w: 42, h: 58,
      vx: 0, vy: 0, facing: 1, grounded: true,
      coyote: 0.1, jumpBuffer: 0, attackTimer: 0, attackCooldown: 0,
      invulnerable: 0, previousBottom: 430, walkPhase: 0,
      ropeId: null, releasedRopeId: null, ropeCooldown: 0,
    };
  }

  function createEnemy(blueprint, index) {
    return {
      id: `cave-monster-${index}`,
      x: blueprint.x, y: blueprint.ground - 42, w: 44, h: 42,
      ground: blueprint.ground, min: blueprint.min, max: blueprint.max,
      dir: blueprint.dir, speed: 55 + index * 5, alive: true,
      phase: index * 1.17, lastHitSerial: -1,
    };
  }

  function createBoss() {
    return {
      active: false, state: "dormant", timer: 0,
      x: 4708, y: 278, w: 132, h: 172,
      health: MAX_BOSS_HEALTH, shield: true,
      plate: { x: 4430, y: 438, w: 88, h: 12, active: false },
      cow: { x: 4075, y: 380, w: 104, h: 70, vx: 0, state: "waiting", direction: 1 },
      targetX: 4580, crownPulse: 0, lastHitSerial: -1,
    };
  }

  function createGame(mode = "playing") {
    return {
      mode, time: 0, visualTime: 0, camera: 0,
      health: MAX_HEALTH, collectedCoins: 0, collectedDiamonds: 0,
      checkpointIndex: 0, player: createPlayer(),
      coins: coinBlueprints.map(([x, y], index) => ({ x, y, index, collected: false })),
      diamonds: diamondBlueprints.map(([x, y], index) => ({ x, y, index, collected: false })),
      enemies: enemyBlueprints.map(createEnemy),
      ropes: ropeBlueprints.map((rope) => ({ ...rope, angle: Math.sin(rope.phase) * 0.025, velocity: 0 })),
      boss: createBoss(), particles: [], messageTimer: 0, shake: 0, victoryTimer: 0,
      tips: { rope: false, plate: false, cow: false },
    };
  }

  function selectCharacter(id, focusChoice = false) {
    if (!characters[id]) return;
    selectedCharacter = id;
    saveCharacter(id);
    document.querySelectorAll("#characterSelect3 .character-choice").forEach((button) => {
      const selected = button.dataset.character === id;
      button.classList.toggle("is-selected", selected);
      button.setAttribute("aria-pressed", String(selected));
      if (selected && focusChoice) button.focus({ preventScroll: true });
    });
    ui.selectedName.textContent = characters[id].name;
    ui.selectedDescription.textContent = characters[id].description;
    ui.selectedHeader.textContent = `Герой: ${characters[id].name}`;
  }

  function startLevel() {
    game = createGame("playing");
    attackSerial = 0;
    clearControls();
    ui.chooser.classList.remove("is-visible");
    ui.chooser.setAttribute("aria-hidden", "true");
    ui.result.classList.remove("is-visible");
    ui.result.hidden = true;
    ui.pauseBadge.hidden = true;
    ui.bossHud.hidden = true;
    ensureAudio();
    playSound("start");
    updateHud();
    showMessage("Ищите голубые алмазы. Над широкими провалами помогут верёвки!", 3.2);
    canvas.focus({ preventScroll: true });
  }

  function openCharacterChooser() {
    clearControls();
    releaseRope(false);
    game.mode = "choosing";
    ui.pauseBadge.hidden = true;
    ui.result.classList.remove("is-visible");
    ui.result.hidden = true;
    ui.chooser.removeAttribute("aria-hidden");
    ui.chooser.classList.add("is-visible");
    setTimeout(() => document.querySelector(`#characterSelect3 [data-character="${selectedCharacter}"]`)?.focus({ preventScroll: true }), 180);
  }

  function showResult(won) {
    clearControls();
    ui.result.hidden = false;
    ui.resultEyebrow.textContent = won ? "Сокровища найдены" : "Шахта подождёт";
    ui.resultTitle.textContent = won ? "Корона больше не мешает!" : "Попробуем ещё раз?";
    const hero = characters[selectedCharacter];
    ui.resultText.textContent = won
      ? `${hero.name} ${hero.resultVerb} ${game.collectedCoins} из ${TOTAL_COINS} монет и ${game.collectedDiamonds} из ${TOTAL_DIAMONDS} алмазов. Белая корова успокоилась, а большой парень снял корону.`
      : `${hero.name} ${hero.resultVerb} ${game.collectedCoins} монет и ${game.collectedDiamonds} алмазов. Флажки помогут быстро вернуться в шахту.`;
    ui.planeTeaser.hidden = !won;
    ui.restartButton.textContent = won ? "Повторить уровень" : "Вернуться в шахту";
    requestAnimationFrame(() => ui.result.classList.add("is-visible"));
    setTimeout(() => ui.restartButton.focus({ preventScroll: true }), 220);
  }

  function completeLevel() {
    if (game.mode !== "playing") return;
    game.mode = "victory";
    game.victoryTimer = 1.45;
    game.player.vx = 0;
    game.player.vy = 0;
    game.boss.state = "defeated";
    game.boss.shield = false;
    game.boss.cow.state = "calm";
    game.boss.cow.vx = 0;
    burst(game.boss.x + 65, 260, palette.gold, 34, 250);
    burst(game.boss.plate.x + 44, 420, palette.diamond, 24, 210);
    playSound("victory");
    showMessage("Корона слетела на мягкую пыль — теперь все могут поделить сокровища!", 2.6);
  }

  function endGame() {
    if (["lost", "won"].includes(game.mode)) return;
    game.mode = "lost";
    releaseRope(false);
    playSound("lose");
    showResult(false);
  }

  function clearControls() {
    controls.keys.clear();
    controls.touch.left = false;
    controls.touch.right = false;
    document.querySelectorAll(".touch-controls button").forEach((button) => button.classList.remove("is-pressed"));
  }

  function togglePause(force = false) {
    if (force && game.mode === "playing") {
      game.mode = "paused";
      ui.pauseBadge.hidden = false;
      clearControls();
      return;
    }
    if (game.mode === "playing") {
      game.mode = "paused";
      ui.pauseBadge.hidden = false;
      clearControls();
    } else if (game.mode === "paused") {
      game.mode = "playing";
      ui.pauseBadge.hidden = true;
      canvas.focus({ preventScroll: true });
    }
  }

  function queueJump() {
    if (game.mode !== "playing") return;
    if (game.player.ropeId) {
      releaseRope(true);
      return;
    }
    game.player.jumpBuffer = 0.14;
  }

  function triggerAttack() {
    if (game.mode !== "playing" || game.player.ropeId) return;
    const player = game.player;
    if (player.attackCooldown > 0) return;
    player.attackTimer = 0.27;
    player.attackCooldown = 0.3;
    attackSerial += 1;
    playSound("swing");
  }

  function releaseRope(launch) {
    const player = game.player;
    if (!player.ropeId) return;
    const rope = game.ropes.find((item) => item.id === player.ropeId);
    player.releasedRopeId = player.ropeId;
    player.ropeId = null;
    // Keep the hero from immediately catching the same rope after a clean release.
    player.ropeCooldown = 0.85;
    if (launch && rope) {
      const tangentialX = Math.cos(rope.angle) * rope.length * rope.velocity;
      const directionBoost = (controls.touch.right || isDown("ArrowRight", "KeyD")) ? 125 : (controls.touch.left || isDown("ArrowLeft", "KeyA")) ? -125 : 0;
      player.vx = clamp(tangentialX + directionBoost, -430, 430);
      player.vy = Math.min(-260, -Math.sin(rope.angle) * rope.length * rope.velocity - 230);
      player.facing = player.vx < 0 ? -1 : 1;
      playSound("jump");
      showMessage("Отпустили верёвку — летим к уступу!", 1.2);
    }
  }

  function isDown(...codes) {
    return codes.some((code) => controls.keys.has(code));
  }

  function update(dt) {
    game.time += dt;
    updateRopes(dt);
    updatePlayer(dt);
    updateCollectibles();
    updateEnemies(dt);
    updateBoss(dt);
    updateParticles(dt);
    updateCamera(dt);
    updateMessage(dt);
    game.shake = Math.max(0, game.shake - dt);
    updateHud();
  }

  function updateVictory(dt) {
    game.time += dt;
    game.victoryTimer -= dt;
    updateParticles(dt);
    updateMessage(dt);
    if (Math.random() < dt * 16) {
      const colors = [palette.gold, palette.diamond, palette.diamondLight, palette.paper];
      const particle = makeParticle(game.camera + 90 + Math.random() * 780, -10, colors[Math.floor(Math.random() * colors.length)], 7);
      particle.vy = 75 + Math.random() * 105;
      particle.gravity = 45;
      particle.life = 2.1;
      particle.maxLife = 2.1;
      game.particles.push(particle);
    }
    if (game.victoryTimer <= 0) {
      game.mode = "won";
      showResult(true);
    }
  }

  function updateRopes(dt) {
    for (const rope of game.ropes) {
      if (game.player.ropeId === rope.id) continue;
      const target = Math.sin(game.visualTime * 0.75 + rope.phase) * 0.035;
      rope.velocity += (target - rope.angle) * dt * 1.8;
      rope.velocity *= Math.pow(0.96, dt * 60);
      rope.angle += rope.velocity * dt;
    }
  }

  function updatePlayer(dt) {
    const player = game.player;
    const left = isDown("ArrowLeft", "KeyA") || controls.touch.left;
    const right = isDown("ArrowRight", "KeyD") || controls.touch.right;
    const direction = Number(right) - Number(left);

    player.attackTimer = Math.max(0, player.attackTimer - dt);
    player.attackCooldown = Math.max(0, player.attackCooldown - dt);
    player.invulnerable = Math.max(0, player.invulnerable - dt);
    player.jumpBuffer = Math.max(0, player.jumpBuffer - dt);
    player.ropeCooldown = Math.max(0, player.ropeCooldown - dt);

    if (player.ropeId) {
      updateRopeRide(dt, direction);
      return;
    }

    if (player.grounded) player.coyote = 0.11;
    else player.coyote = Math.max(0, player.coyote - dt);

    if (player.jumpBuffer > 0 && player.coyote > 0) {
      player.vy = -JUMP_SPEED;
      player.grounded = false;
      player.coyote = 0;
      player.jumpBuffer = 0;
      burst(player.x + player.w / 2, player.y + player.h, "#c39a67", 5, 80);
      playSound("jump");
    }

    const acceleration = player.grounded ? 1850 : 1120;
    const target = direction * MOVE_SPEED;
    player.vx = moveToward(player.vx, target, acceleration * dt);
    if (direction !== 0) {
      player.facing = direction;
      player.walkPhase += Math.abs(player.vx) * dt * 0.045;
    }

    player.previousBottom = player.y + player.h;
    player.x += player.vx * dt;
    player.vy += GRAVITY * dt;
    player.y += player.vy * dt;
    player.grounded = false;

    let landing = null;
    for (const platform of staticPlatforms) {
      const overlapsX = player.x + player.w > platform.x + 4 && player.x < platform.x + platform.w - 4;
      const crossedTop = player.previousBottom <= platform.y + 6 && player.y + player.h >= platform.y;
      if (overlapsX && crossedTop && player.vy >= -80 && (!landing || platform.y < landing.y)) landing = platform;
    }

    if (landing) {
      player.y = landing.y - player.h;
      player.vy = 0;
      player.grounded = true;
    }

    tryGrabRope();
    player.x = clamp(player.x, 0, WORLD_WIDTH - player.w);
    if (player.y > HEIGHT + 100) fallAndRespawn();

    updateCheckpoint();
    if (player.attackTimer > 0) resolveAttack();
  }

  function updateRopeRide(dt, direction) {
    const player = game.player;
    const rope = game.ropes.find((item) => item.id === player.ropeId);
    if (!rope) {
      player.ropeId = null;
      return;
    }
    rope.velocity += (-Math.sin(rope.angle) * 3.7 + direction * 3.25) * dt;
    rope.velocity *= Math.pow(0.993, dt * 60);
    rope.angle += rope.velocity * dt;
    if (Math.abs(rope.angle) > 0.92) {
      rope.angle = clamp(rope.angle, -0.92, 0.92);
      rope.velocity *= -0.3;
    }
    const end = ropeEnd(rope);
    player.previousBottom = player.y + player.h;
    player.x = end.x - player.w / 2;
    player.y = end.y - player.h / 2;
    player.vx = Math.cos(rope.angle) * rope.length * rope.velocity;
    player.vy = -Math.sin(rope.angle) * rope.length * rope.velocity;
    player.grounded = false;
    if (direction !== 0) player.facing = direction;
    if (player.y > HEIGHT + 80) {
      releaseRope(false);
      fallAndRespawn();
    }
  }

  function tryGrabRope() {
    const player = game.player;
    if (player.ropeCooldown > 0 || player.grounded || player.vy < -420) return;
    const centerX = player.x + player.w / 2;
    const centerY = player.y + player.h / 2;
    for (const rope of game.ropes) {
      const end = ropeEnd(rope);
      const distance = Math.hypot(centerX - end.x, centerY - end.y);
      if (player.releasedRopeId === rope.id) {
        if (distance < 150) continue;
        player.releasedRopeId = null;
      }
      if (distance > 82) continue;
      player.ropeId = rope.id;
      rope.angle = clamp(Math.asin(clamp((centerX - rope.x) / rope.length, -0.85, 0.85)), -0.85, 0.85);
      rope.velocity = clamp(player.vx / Math.max(80, Math.cos(rope.angle) * rope.length), -1.8, 1.8);
      player.attackTimer = 0;
      playSound("grab");
      if (!game.tips.rope) {
        game.tips.rope = true;
        showMessage("Верёвка поймана! A/D раскачивают, Space или ↑ отпускает.", 3);
      }
      return;
    }
  }

  function ropeEnd(rope) {
    return {
      x: rope.x + Math.sin(rope.angle) * rope.length,
      y: rope.top + Math.cos(rope.angle) * rope.length,
    };
  }

  function updateCheckpoint() {
    const player = game.player;
    for (let index = checkpointBlueprints.length - 1; index > game.checkpointIndex; index -= 1) {
      if (player.x < checkpointBlueprints[index].threshold) continue;
      game.checkpointIndex = index;
      game.health = Math.min(MAX_HEALTH, game.health + 1);
      playSound("checkpoint");
      showMessage("Флажок зажёг фонарь: контрольная точка и +1 сила!", 2.1);
      break;
    }
  }

  function fallAndRespawn() {
    game.health -= 1;
    playSound("hurt");
    if (game.health <= 0) {
      endGame();
      return;
    }
    releaseRope(false);
    const checkpoint = checkpointBlueprints[game.checkpointIndex];
    Object.assign(game.player, {
      x: checkpoint.x, y: checkpoint.y, vx: 0, vy: 0, grounded: true,
      invulnerable: 1.4, ropeId: null, releasedRopeId: null, ropeCooldown: 0.5,
    });
    showMessage("Герой зацепился за страховочную сетку и вернулся к флажку.", 2.1);
  }

  function updateCollectibles() {
    const player = game.player;
    const px = player.x + player.w / 2;
    const py = player.y + player.h / 2;
    for (const coin of game.coins) {
      if (coin.collected || Math.hypot(px - coin.x, py - coin.y) > 38) continue;
      coin.collected = true;
      game.collectedCoins += 1;
      burst(coin.x, coin.y, palette.gold, 10, 160);
      playSound("coin");
    }
    for (const diamond of game.diamonds) {
      if (diamond.collected || Math.hypot(px - diamond.x, py - diamond.y) > 42) continue;
      diamond.collected = true;
      game.collectedDiamonds += 1;
      burst(diamond.x, diamond.y, palette.diamond, 14, 185);
      playSound("diamond");
      showMessage(`Алмаз найден: ${game.collectedDiamonds} из ${TOTAL_DIAMONDS}.`, 1.2);
    }
  }

  function updateEnemies(dt) {
    const player = game.player;
    for (const enemy of game.enemies) {
      if (!enemy.alive) continue;
      enemy.x += enemy.dir * enemy.speed * dt;
      if (enemy.x <= enemy.min || enemy.x + enemy.w >= enemy.max) {
        enemy.dir *= -1;
        enemy.x = clamp(enemy.x, enemy.min, enemy.max - enemy.w);
      }
      enemy.phase += dt * 4;
      if (!rectsOverlap(player, enemy)) continue;
      const stomp = player.vy > 120 && player.previousBottom <= enemy.y + 13;
      if (stomp) {
        player.y = enemy.y - player.h;
        player.vy = -520;
        defeatEnemy(enemy, true);
      } else {
        hurtPlayer(enemy.x + enemy.w / 2, "Шахтный монстр боднул героя!");
      }
    }
  }

  function resolveAttack() {
    const player = game.player;
    const box = {
      x: player.facing > 0 ? player.x + player.w - 4 : player.x - 72,
      y: player.y + 8, w: 76, h: 42,
    };
    for (const enemy of game.enemies) {
      if (!enemy.alive || enemy.lastHitSerial === attackSerial || !rectsOverlap(box, enemy)) continue;
      enemy.lastHitSerial = attackSerial;
      defeatEnemy(enemy, false);
    }
    if (game.boss.active && game.boss.state !== "defeated") {
      const cow = game.boss.cow;
      if (rectsOverlap(box, cow)) {
        playSound("clang");
        showMessage("Белая корова от штанги только сердито фыркает — её нужно перепрыгнуть!", 1.6);
      } else if (rectsOverlap(box, game.boss)) {
        playSound("clang");
        showMessage(game.boss.shield ? "Корона сияет — сначала заманите корову на плиту!" : "Штанга не поможет: прыгайте на корону сверху!", 1.8);
      }
    }
  }

  function defeatEnemy(enemy, stomped) {
    if (!enemy.alive) return;
    enemy.alive = false;
    burst(enemy.x + enemy.w / 2, enemy.y + enemy.h / 2, palette.diamond, 12, 170);
    playSound(stomped ? "stomp" : "hit");
    showMessage(stomped ? "Точный прыжок! Монстр спрятался в норке." : "Штанга звякнула — монстр убежал!", 1.45);
  }

  function hurtPlayer(sourceX, message) {
    const player = game.player;
    if (player.invulnerable > 0 || game.mode !== "playing") return false;
    if (player.ropeId) releaseRope(false);
    game.health -= 1;
    player.invulnerable = 1.45;
    player.vx = player.x + player.w / 2 < sourceX ? -260 : 260;
    player.vy = -430;
    game.shake = 0.22;
    burst(player.x + player.w / 2, player.y + player.h / 2, palette.berry, 12, 180);
    playSound("hurt");
    showMessage(message, 1.8);
    if (game.health <= 0) endGame();
    return true;
  }

  function beginBossFight() {
    const boss = game.boss;
    boss.active = true;
    boss.state = "intro";
    boss.timer = 1.35;
    boss.shield = true;
    boss.cow.x = 4075;
    boss.cow.state = "waiting";
    boss.cow.vx = 0;
    game.health = MAX_HEALTH;
    game.checkpointIndex = checkpointBlueprints.length - 1;
    game.player.x = Math.max(game.player.x, ARENA_START + 35);
    ui.bossHud.hidden = false;
    playSound("boss");
    showMessage("Большой парень поднял золотую корону. Белая корова готовится к разбегу!", 3.2);
  }

  function beginCowWarning() {
    const boss = game.boss;
    boss.state = "cowWarn";
    boss.timer = 1.45;
    boss.shield = true;
    boss.plate.active = false;
    boss.cow.state = "warning";
    boss.cow.vx = 0;
    boss.targetX = clamp(game.player.x + game.player.w / 2, ARENA_START + 90, boss.x - 45);
    boss.cow.direction = boss.targetX >= boss.cow.x ? 1 : -1;
    playSound("warning");
    showMessage("Корова скребёт копытом! Встаньте справа от плиты и готовьтесь прыгать.", 2);
  }

  function startCowCharge() {
    const boss = game.boss;
    boss.state = "cowCharge";
    boss.timer = 2.25;
    boss.cow.state = "charge";
    boss.cow.vx = boss.cow.direction * (350 + (MAX_BOSS_HEALTH - boss.health) * 38);
    playSound("charge");
  }

  function openBossVulnerability() {
    const boss = game.boss;
    boss.state = "vulnerable";
    boss.timer = 3.8;
    boss.shield = false;
    boss.plate.active = true;
    boss.cow.state = "stunned";
    boss.cow.vx = 0;
    game.shake = 0.2;
    burst(boss.plate.x + boss.plate.w / 2, boss.plate.y, palette.diamond, 22, 210);
    playSound("shieldBreak");
    showMessage("Плита нажата! Корона погасла — прыгайте на босса сверху!", 2.4);
  }

  function resetCow() {
    const boss = game.boss;
    boss.cow.x = 4075;
    boss.cow.y = 380;
    boss.cow.vx = 0;
    boss.cow.state = "waiting";
    boss.plate.active = false;
    boss.shield = true;
  }

  function updateBoss(dt) {
    const boss = game.boss;
    const player = game.player;
    if (!boss.active && player.x > ARENA_START + 20) beginBossFight();
    if (!boss.active) return;

    boss.crownPulse += dt;
    boss.timer = Math.max(0, boss.timer - dt);

    if (boss.state === "intro" && boss.timer <= 0) {
      beginCowWarning();
    } else if (boss.state === "cowWarn" && boss.timer <= 0) {
      startCowCharge();
    } else if (boss.state === "cowWarn") {
      // The warning line follows the hero, so moving behind the plate during
      // the telegraph still changes the upcoming charge fairly.
      boss.targetX = clamp(player.x + player.w / 2, ARENA_START + 90, boss.x - 45);
      boss.cow.direction = boss.targetX >= boss.cow.x ? 1 : -1;
    } else if (boss.state === "cowCharge") {
      boss.cow.x += boss.cow.vx * dt;
      resolveCowCollision();
      // The cow must run across the middle of the plate before it clicks.
      // A hero waiting immediately behind it therefore has to jump the cow.
      if (boss.cow.direction > 0 && boss.cow.x >= boss.plate.x + boss.plate.w / 2) {
        openBossVulnerability();
      } else if (boss.timer <= 0 || boss.cow.x < ARENA_START + 20 || boss.cow.x + boss.cow.w > boss.x - 8) {
        boss.state = "cowRecover";
        boss.timer = 0.8;
        boss.cow.state = "tired";
        boss.cow.vx = 0;
        showMessage("Корова промахнулась. Станьте за плитой перед новым разбегом.", 1.6);
      }
    } else if (boss.state === "cowRecover" && boss.timer <= 0) {
      resetCow();
      beginCowWarning();
    } else if (boss.state === "vulnerable" && boss.timer <= 0) {
      resetCow();
      beginCowWarning();
      showMessage("Корона снова засияла. Нужен ещё один разбег через плиту.", 1.8);
    } else if (boss.state === "hurt" && boss.timer <= 0) {
      resetCow();
      boss.state = "intro";
      boss.timer = 0.75;
    }

    resolveBossCollision();
  }

  function resolveCowCollision() {
    const boss = game.boss;
    const cow = boss.cow;
    const player = game.player;
    if (!rectsOverlap(player, cow) || cow.state === "stunned") return;
    const crossedTop = player.vy > 90 && player.previousBottom <= cow.y + 22;
    if (crossedTop) {
      player.y = cow.y - player.h;
      player.vy = -560;
      if (!game.tips.cow) {
        game.tips.cow = true;
        showMessage("Ловко перепрыгнули корову! Теперь заманите её копытами на плиту.", 2.2);
      }
      return;
    }
    hurtPlayer(cow.x + cow.w / 2, "Белая корова пронеслась мимо и толкнула героя!");
  }

  function resolveBossCollision() {
    const boss = game.boss;
    const player = game.player;
    if (boss.state === "defeated" || !rectsOverlap(player, boss)) return;
    // A generous crown zone keeps the signature stomp readable for children
    // even when the hero reaches the apex a few pixels before the boss.
    const crossedHead = player.vy > 70 && player.previousBottom <= boss.y + 46 && player.y + player.h >= boss.y;
    if (crossedHead) {
      player.y = boss.y - player.h;
      player.vy = -610;
      if (boss.state === "vulnerable" && !boss.shield) damageBoss();
      else {
        burst(player.x + player.w / 2, player.y + player.h, palette.gold, 11, 170);
        playSound("clang");
        showMessage("Сияющая корона оттолкнула героя. Сначала нужна напольная плита!", 1.8);
      }
      return;
    }
    if (boss.state === "vulnerable" && !boss.shield) return;
    const leftSide = player.x + player.w / 2 < boss.x + boss.w / 2;
    player.x = leftSide ? boss.x - player.w - 4 : boss.x + boss.w + 4;
    player.vx = leftSide ? -190 : 190;
    hurtPlayer(boss.x + boss.w / 2, "Большой парень осторожно отодвинул героя от короны.");
  }

  function damageBoss() {
    const boss = game.boss;
    boss.health -= 1;
    game.health = Math.min(MAX_HEALTH, game.health + 1);
    boss.state = boss.health > 0 ? "hurt" : "defeated";
    boss.timer = 0.85;
    boss.shield = false;
    game.shake = 0.28;
    burst(boss.x + boss.w / 2, boss.y + 5, palette.gold, 24, 255);
    playSound("bossHit");
    if (boss.health <= 0) completeLevel();
    else showMessage(`Корона качнулась! +1 сила. Осталось точных прыжков: ${boss.health}.`, 2.1);
  }

  function updateParticles(dt) {
    for (const particle of game.particles) {
      particle.life -= dt;
      particle.vy += particle.gravity * dt;
      particle.x += particle.vx * dt;
      particle.y += particle.vy * dt;
      particle.rotation += particle.spin * dt;
    }
    game.particles = game.particles.filter((particle) => particle.life > 0);
  }

  function makeParticle(x, y, color, size = 5) {
    return {
      x, y, color, size, vx: (Math.random() - 0.5) * 160,
      vy: -60 - Math.random() * 120, gravity: 420,
      life: 0.8 + Math.random() * 0.45, maxLife: 1.2,
      rotation: Math.random() * Math.PI, spin: (Math.random() - 0.5) * 5,
    };
  }

  function burst(x, y, color, count = 10, power = 160) {
    for (let index = 0; index < count; index += 1) {
      const particle = makeParticle(x, y, color, 3 + Math.random() * 5);
      const angle = Math.random() * Math.PI * 2;
      const speed = 45 + Math.random() * power;
      particle.vx = Math.cos(angle) * speed;
      particle.vy = Math.sin(angle) * speed - 55;
      game.particles.push(particle);
    }
  }

  function updateCamera(dt) {
    let target = clamp(game.player.x - WIDTH * 0.3, 0, WORLD_WIDTH - WIDTH);
    if (game.boss.active) target = WORLD_WIDTH - WIDTH;
    game.camera += (target - game.camera) * Math.min(1, dt * 5.2);
  }

  function updateMessage(dt) {
    if (game.messageTimer <= 0) return;
    game.messageTimer = Math.max(0, game.messageTimer - dt);
    if (game.messageTimer === 0) ui.message.classList.remove("is-visible");
  }

  function showMessage(text, duration = 2) {
    ui.message.textContent = text;
    ui.message.classList.add("is-visible");
    game.messageTimer = duration;
  }

  function bossStateLabel() {
    const labels = {
      intro: "корона защищает",
      cowWarn: "корова готовится",
      cowCharge: "корова разбежалась",
      cowRecover: "готовится снова",
      vulnerable: "плита нажата · прыгайте сверху",
      hurt: "корона качнулась",
      defeated: "корона снята",
    };
    return labels[game.boss.state] || "корона защищает";
  }

  function updateHud() {
    ui.health.textContent = "♥".repeat(Math.max(0, game.health)) + "♡".repeat(Math.max(0, MAX_HEALTH - game.health));
    ui.health.setAttribute("aria-label", `${game.health} из ${MAX_HEALTH} единиц здоровья`);
    ui.coins.textContent = `${game.collectedCoins} / ${TOTAL_COINS}`;
    ui.diamonds.textContent = `${game.collectedDiamonds} / ${TOTAL_DIAMONDS}`;
    ui.bossState.textContent = bossStateLabel();
    ui.bossBar.style.transform = `scaleX(${Math.max(0, game.boss.health) / MAX_BOSS_HEALTH})`;
    ui.bossTrack.setAttribute("aria-valuenow", String(Math.max(0, game.boss.health)));
  }

  function draw() {
    ctx.clearRect(0, 0, WIDTH, HEIGHT);
    drawMineBackground();
    ctx.save();
    const shakeX = game.shake > 0 ? (Math.random() - 0.5) * 10 * (game.shake / 0.3) : 0;
    const shakeY = game.shake > 0 ? (Math.random() - 0.5) * 7 * (game.shake / 0.3) : 0;
    ctx.translate(-game.camera + shakeX, shakeY);
    drawTimberAndRails();
    drawPlatforms();
    drawCheckpoints();
    drawRopes();
    drawCollectibles();
    drawEnemies();
    if (game.boss.active) drawBossArena();
    drawPlayer();
    drawParticles();
    ctx.restore();
    drawMineVignette();
  }

  function drawMineBackground() {
    const gradient = ctx.createLinearGradient(0, 0, 0, HEIGHT);
    gradient.addColorStop(0, "#172a34");
    gradient.addColorStop(0.6, "#304751");
    gradient.addColorStop(1, "#1c3039");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    ctx.save();
    ctx.translate(-(game.camera * 0.14) % 310, 0);
    for (let x = -320; x < WIDTH + 620; x += 310) {
      ctx.fillStyle = "#203641";
      ctx.beginPath();
      ctx.moveTo(x, 0); ctx.lineTo(x + 145, 78); ctx.lineTo(x + 265, 24); ctx.lineTo(x + 340, 0); ctx.closePath(); ctx.fill();
      ctx.fillStyle = "rgba(98,215,238,.12)";
      ctx.beginPath(); ctx.moveTo(x + 105, 170); ctx.lineTo(x + 124, 116); ctx.lineTo(x + 143, 170); ctx.closePath(); ctx.fill();
    }
    ctx.restore();

    ctx.fillStyle = "rgba(255,208,90,.08)";
    for (let index = 0; index < 5; index += 1) {
      const x = 90 + index * 210 - (game.camera * 0.04) % 160;
      const light = ctx.createRadialGradient(x, 110, 8, x, 110, 105);
      light.addColorStop(0, "rgba(255,208,90,.18)");
      light.addColorStop(1, "rgba(255,208,90,0)");
      ctx.fillStyle = light;
      ctx.fillRect(x - 110, 0, 220, 230);
    }
  }

  function drawTimberAndRails() {
    for (let x = 80; x < WORLD_WIDTH; x += 430) {
      ctx.fillStyle = palette.wood;
      ctx.fillRect(x, 105, 18, 345);
      ctx.fillRect(x + 155, 105, 18, 345);
      ctx.fillStyle = palette.woodLight;
      ctx.fillRect(x - 6, 102, 186, 15);
      ctx.strokeStyle = "#5e3d31";
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(x + 9, 118); ctx.lineTo(x + 164, 390); ctx.stroke();
    }
    ctx.strokeStyle = "#b8c2c5";
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(0, 467); ctx.lineTo(WORLD_WIDTH, 467); ctx.moveTo(0, 493); ctx.lineTo(WORLD_WIDTH, 493); ctx.stroke();
    ctx.strokeStyle = "#724a35";
    ctx.lineWidth = 8;
    for (let x = 0; x < WORLD_WIDTH; x += 72) {
      ctx.beginPath(); ctx.moveTo(x, 458); ctx.lineTo(x + 18, 502); ctx.stroke();
    }
  }

  function drawPlatforms() {
    const tones = ["#76513d", "#5f4a42", "#4d5553"];
    for (const platform of staticPlatforms) {
      ctx.fillStyle = tones[platform.tone];
      ctx.fillRect(platform.x, platform.y, platform.w, HEIGHT - platform.y + 90);
      ctx.fillStyle = palette.woodLight;
      ctx.fillRect(platform.x, platform.y, platform.w, 7);
      ctx.fillStyle = "rgba(16,41,58,.34)";
      for (let x = platform.x + 25; x < platform.x + platform.w - 15; x += 66) {
        ctx.beginPath(); ctx.arc(x, platform.y + 32 + (x % 3) * 9, 8 + (x % 2) * 4, 0, Math.PI * 2); ctx.fill();
      }
    }
  }

  function drawCheckpoints() {
    checkpointBlueprints.forEach((checkpoint, index) => {
      const active = index <= game.checkpointIndex;
      ctx.strokeStyle = active ? palette.gold : "#81939a";
      ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(checkpoint.x, checkpoint.y + 58); ctx.lineTo(checkpoint.x, checkpoint.y - 6); ctx.stroke();
      ctx.fillStyle = active ? palette.diamond : "#66737d";
      ctx.beginPath(); ctx.moveTo(checkpoint.x + 2, checkpoint.y); ctx.lineTo(checkpoint.x + 38, checkpoint.y + 10); ctx.lineTo(checkpoint.x + 2, checkpoint.y + 23); ctx.closePath(); ctx.fill();
      if (active) {
        ctx.fillStyle = "rgba(255,208,90,.24)";
        ctx.beginPath(); ctx.arc(checkpoint.x, checkpoint.y - 7, 24, 0, Math.PI * 2); ctx.fill();
      }
    });
  }

  function drawRopes() {
    for (const rope of game.ropes) {
      const end = ropeEnd(rope);
      ctx.fillStyle = palette.woodLight;
      ctx.strokeStyle = palette.deep;
      ctx.lineWidth = 4;
      ctx.fillRect(rope.x - 28, rope.top - 12, 56, 18);
      ctx.strokeRect(rope.x - 28, rope.top - 12, 56, 18);
      ctx.strokeStyle = "#f4d08f";
      ctx.lineWidth = 8;
      ctx.beginPath(); ctx.moveTo(rope.x, rope.top); ctx.lineTo(end.x, end.y); ctx.stroke();
      ctx.strokeStyle = "#6b4936";
      ctx.lineWidth = 2;
      ctx.setLineDash([8, 7]);
      ctx.beginPath(); ctx.moveTo(rope.x, rope.top); ctx.lineTo(end.x, end.y); ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = palette.gold;
      ctx.beginPath(); ctx.arc(end.x, end.y, 10, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = palette.deep; ctx.lineWidth = 3; ctx.stroke();
    }
  }

  function drawCollectibles() {
    for (const coin of game.coins) {
      if (coin.collected) continue;
      const bob = Math.sin(game.visualTime * 4 + coin.index) * 4;
      ctx.fillStyle = palette.gold;
      ctx.strokeStyle = "#a96b20";
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(coin.x, coin.y + bob, 12, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#fff1a8";
      ctx.fillRect(coin.x - 2, coin.y - 7 + bob, 4, 14);
    }
    for (const diamond of game.diamonds) {
      if (diamond.collected) continue;
      const bob = Math.sin(game.visualTime * 3.5 + diamond.index * 1.4) * 5;
      ctx.save(); ctx.translate(diamond.x, diamond.y + bob);
      ctx.fillStyle = "rgba(98,215,238,.2)";
      ctx.beginPath(); ctx.arc(0, 0, 25, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = palette.diamond;
      ctx.strokeStyle = palette.diamondLight;
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(0, -17); ctx.lineTo(15, -4); ctx.lineTo(8, 17); ctx.lineTo(-8, 17); ctx.lineTo(-15, -4); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = palette.ink; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(-15, -4); ctx.lineTo(15, -4); ctx.moveTo(0, -17); ctx.lineTo(-4, -4); ctx.lineTo(0, 17); ctx.lineTo(5, -4); ctx.closePath(); ctx.stroke();
      ctx.restore();
    }
  }

  function drawEnemies() {
    for (const enemy of game.enemies) {
      if (!enemy.alive) continue;
      const bounce = Math.sin(enemy.phase) * 2;
      ctx.save(); ctx.translate(enemy.x + enemy.w / 2, enemy.y + enemy.h + bounce);
      ctx.fillStyle = "#5b315d"; ctx.strokeStyle = palette.deep; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.ellipse(0, -18, 20, 18, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = palette.diamond;
      ctx.beginPath(); ctx.arc(-7, -21, 4, 0, Math.PI * 2); ctx.arc(7, -21, 4, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = palette.deep;
      ctx.beginPath(); ctx.arc(-7, -21, 1.8, 0, Math.PI * 2); ctx.arc(7, -21, 1.8, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = palette.woodLight; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(-14, -6); ctx.lineTo(-20, 1); ctx.moveTo(14, -6); ctx.lineTo(20, 1); ctx.stroke();
      ctx.restore();
    }
  }

  function drawBossArena() {
    const boss = game.boss;
    const cow = boss.cow;
    const plate = boss.plate;

    ctx.fillStyle = plate.active ? palette.diamond : "#b97845";
    ctx.strokeStyle = palette.deep; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.roundRect(plate.x, plate.y, plate.w, plate.h + 7, 5); ctx.fill(); ctx.stroke();
    ctx.fillStyle = plate.active ? "rgba(98,215,238,.22)" : "rgba(255,208,90,.12)";
    ctx.beginPath(); ctx.ellipse(plate.x + plate.w / 2, plate.y + 9, 72, 24, 0, 0, Math.PI * 2); ctx.fill();

    if (boss.state === "cowWarn") {
      ctx.strokeStyle = "rgba(201,61,99,.72)";
      ctx.lineWidth = 8;
      ctx.setLineDash([18, 12]);
      ctx.beginPath(); ctx.moveTo(cow.x + cow.w / 2, GROUND - 7); ctx.lineTo(boss.targetX, GROUND - 7); ctx.stroke();
      ctx.setLineDash([]);
    }

    drawCow(cow);
    drawCrownedBoss(boss);
  }

  function drawCow(cow) {
    const running = cow.state === "charge";
    const bob = running ? Math.sin(game.visualTime * 18) * 3 : Math.sin(game.visualTime * 3) * 1.5;
    ctx.save(); ctx.translate(cow.x + cow.w / 2, cow.y + cow.h + bob); ctx.scale(cow.direction || 1, 1);
    ctx.fillStyle = palette.cow; ctx.strokeStyle = palette.deep; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.ellipse(0, -30, 43, 28, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#88949d";
    ctx.beginPath(); ctx.ellipse(-12, -35, 14, 10, -0.2, 0, Math.PI * 2); ctx.ellipse(23, -24, 11, 8, 0.3, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = palette.cowLight; ctx.strokeStyle = palette.deep;
    ctx.beginPath(); ctx.ellipse(36, -43, 24, 21, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#d7c7ba"; ctx.beginPath(); ctx.ellipse(49, -37, 16, 10, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = palette.deep; ctx.beginPath(); ctx.arc(44, -48, 3, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = palette.gold; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(25, -58); ctx.lineTo(18, -70); ctx.moveTo(43, -61); ctx.lineTo(48, -74); ctx.stroke();
    ctx.strokeStyle = palette.deep; ctx.lineWidth = 7;
    const legKick = running ? Math.sin(game.visualTime * 20) * 8 : 0;
    ctx.beginPath(); ctx.moveTo(-25, -10); ctx.lineTo(-30 - legKick, 0); ctx.moveTo(12, -9); ctx.lineTo(20 + legKick, 0); ctx.stroke();
    ctx.strokeStyle = "#66737d"; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(-43, -33); ctx.quadraticCurveTo(-62, -46, -55, -58); ctx.stroke();
    ctx.restore();
  }

  function drawCrownedBoss(boss) {
    const vulnerable = boss.state === "vulnerable";
    ctx.save(); ctx.translate(boss.x + boss.w / 2, boss.y + boss.h);
    if (boss.shield) {
      const pulse = 0.86 + Math.sin(boss.crownPulse * 7) * 0.08;
      ctx.strokeStyle = `rgba(255,208,90,${pulse})`; ctx.lineWidth = 8;
      ctx.beginPath(); ctx.ellipse(0, -84, 76, 94, 0, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.fillStyle = palette.jacket; ctx.strokeStyle = palette.deep; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.ellipse(0, -63, 55, 69, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = palette.jacketLight; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(0, -118); ctx.lineTo(0, -15); ctx.stroke();
    ctx.fillStyle = palette.bossSkin; ctx.strokeStyle = palette.deep; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.arc(0, -135, 40, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = palette.bossSkinLight;
    ctx.beginPath(); ctx.ellipse(0, -126, 25, 17, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = palette.deep;
    ctx.beginPath(); ctx.arc(-13, -143, 4, 0, Math.PI * 2); ctx.arc(13, -143, 4, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = palette.deep; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(0, -127, 12, 0.1, Math.PI - 0.1); ctx.stroke();
    ctx.fillStyle = palette.gold; ctx.strokeStyle = palette.deep; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(-34, -168); ctx.lineTo(-25, -200); ctx.lineTo(-8, -181); ctx.lineTo(3, -207); ctx.lineTo(17, -181); ctx.lineTo(34, -199); ctx.lineTo(34, -163); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = palette.berry; ctx.beginPath(); ctx.arc(3, -185, 5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = palette.bossSkin; ctx.lineWidth = 18; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(-45, -85); ctx.lineTo(-68, -48); ctx.moveTo(45, -85); ctx.lineTo(68, -48); ctx.stroke();
    ctx.strokeStyle = palette.deep; ctx.lineWidth = 11;
    ctx.beginPath(); ctx.moveTo(-25, -12); ctx.lineTo(-30, 0); ctx.moveTo(25, -12); ctx.lineTo(30, 0); ctx.stroke();
    if (vulnerable) {
      for (let index = 0; index < 5; index += 1) {
        const angle = game.visualTime * 3 + (Math.PI * 2 * index) / 5;
        drawStar(Math.cos(angle) * 48, -206 + Math.sin(angle) * 9, 8, palette.diamond);
      }
    }
    ctx.restore();
  }

  function drawPlayer() {
    const player = game.player;
    if (player.invulnerable > 0 && Math.floor(player.invulnerable * 14) % 2 === 0) return;
    const character = characters[selectedCharacter];
    const swing = player.ropeId ? Math.sin(game.visualTime * 7) * 0.08 : 0;
    ctx.save();
    ctx.translate(player.x + player.w / 2, player.y + player.h);
    ctx.scale(player.facing, 1);
    ctx.rotate(swing);
    const step = player.grounded ? Math.sin(player.walkPhase) * 4 : 0;

    ctx.strokeStyle = palette.deep; ctx.lineWidth = 5; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(-9, -14); ctx.lineTo(-12 + step, 0); ctx.moveTo(9, -14); ctx.lineTo(12 - step, 0); ctx.stroke();
    ctx.fillStyle = character.outfit; ctx.strokeStyle = palette.deep; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.ellipse(0, -28, 17, 22, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = character.fur; ctx.strokeStyle = palette.deep;
    ctx.beginPath(); ctx.arc(0, -54, 18, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    if (character.type === "dog") {
      ctx.fillStyle = character.light;
      ctx.beginPath(); ctx.ellipse(-17, -56, 8, 15, -0.35, 0, Math.PI * 2); ctx.ellipse(17, -56, 8, 15, 0.35, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    } else {
      ctx.beginPath(); ctx.moveTo(-15, -65); ctx.lineTo(-9, -78); ctx.lineTo(-2, -66); ctx.closePath(); ctx.moveTo(15, -65); ctx.lineTo(9, -78); ctx.lineTo(2, -66); ctx.closePath(); ctx.fill(); ctx.stroke();
    }
    ctx.fillStyle = character.light; ctx.beginPath(); ctx.ellipse(0, -49, 11, 8, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = palette.deep; ctx.beginPath(); ctx.arc(-6, -57, 2.5, 0, Math.PI * 2); ctx.arc(6, -57, 2.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = character.accent;
    if (character.accessory === "hat") {
      ctx.strokeStyle = palette.deep; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(0, -72, 24, 5, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); ctx.fillRect(-10, -86, 20, 14);
    } else if (character.accessory === "scarf") {
      ctx.fillRect(-17, -42, 34, 6); ctx.fillRect(9, -38, 6, 16);
    } else if (character.accessory === "collar") {
      ctx.fillRect(-16, -42, 32, 6);
    } else {
      ctx.beginPath(); ctx.moveTo(-12, -42); ctx.lineTo(0, -35); ctx.lineTo(12, -42); ctx.lineTo(0, -47); ctx.closePath(); ctx.fill();
    }
    if (player.ropeId) {
      ctx.strokeStyle = character.fur; ctx.lineWidth = 8;
      ctx.beginPath(); ctx.moveTo(-12, -35); ctx.lineTo(-5, -63); ctx.moveTo(12, -35); ctx.lineTo(5, -63); ctx.stroke();
    }
    if (player.attackTimer > 0) {
      const progress = 1 - player.attackTimer / 0.27;
      ctx.save(); ctx.translate(12, -34); ctx.rotate(-1.1 + progress * 2.2);
      ctx.strokeStyle = "#c8d0d2"; ctx.lineWidth = 7;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(48, 0); ctx.stroke();
      ctx.fillStyle = "#66737d"; ctx.fillRect(42, -9, 19, 18); ctx.restore();
    }
    ctx.restore();
  }

  function drawParticles() {
    for (const particle of game.particles) {
      ctx.save(); ctx.globalAlpha = clamp(particle.life / particle.maxLife, 0, 1);
      ctx.translate(particle.x, particle.y); ctx.rotate(particle.rotation);
      ctx.fillStyle = particle.color; ctx.fillRect(-particle.size / 2, -particle.size / 2, particle.size, particle.size);
      ctx.restore();
    }
  }

  function drawMineVignette() {
    const gradient = ctx.createRadialGradient(WIDTH / 2, HEIGHT / 2, 190, WIDTH / 2, HEIGHT / 2, 620);
    gradient.addColorStop(0, "rgba(0,0,0,0)");
    gradient.addColorStop(1, "rgba(4,18,25,.42)");
    ctx.fillStyle = gradient; ctx.fillRect(0, 0, WIDTH, HEIGHT);
  }

  function drawStar(x, y, radius, color) {
    ctx.save(); ctx.translate(x, y); ctx.fillStyle = color; ctx.strokeStyle = palette.deep; ctx.lineWidth = 2;
    ctx.beginPath();
    for (let point = 0; point < 10; point += 1) {
      const angle = -Math.PI / 2 + point * Math.PI / 5;
      const r = point % 2 === 0 ? radius : radius * 0.45;
      const px = Math.cos(angle) * r; const py = Math.sin(angle) * r;
      if (point === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
  }

  function moveToward(value, target, amount) {
    if (value < target) return Math.min(value + amount, target);
    if (value > target) return Math.max(value - amount, target);
    return target;
  }

  function rectsOverlap(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  }

  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

  function ensureAudio() {
    if (audioContext) return;
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (AudioContextClass) audioContext = new AudioContextClass();
  }

  function tone(frequency, duration, type = "sine", volume = 0.04, delay = 0) {
    ensureAudio();
    if (!audioContext) return;
    if (audioContext.state === "suspended") audioContext.resume();
    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();
    const start = audioContext.currentTime + delay;
    oscillator.type = type; oscillator.frequency.setValueAtTime(frequency, start);
    gain.gain.setValueAtTime(volume, start); gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
    oscillator.connect(gain); gain.connect(audioContext.destination); oscillator.start(start); oscillator.stop(start + duration);
  }

  function playSound(name) {
    const sounds = {
      start: () => { tone(294, 0.12); tone(440, 0.17, "sine", 0.04, 0.1); },
      jump: () => tone(330, 0.12, "triangle", 0.035),
      grab: () => { tone(260, 0.1, "triangle", 0.03); tone(390, 0.13, "sine", 0.025, 0.06); },
      swing: () => tone(175, 0.08, "sawtooth", 0.025),
      coin: () => { tone(740, 0.08); tone(988, 0.12, "sine", 0.035, 0.06); },
      diamond: () => { tone(880, 0.1, "sine", 0.04); tone(1175, 0.2, "sine", 0.035, 0.07); },
      hit: () => tone(220, 0.11, "square", 0.035),
      stomp: () => tone(150, 0.12, "square", 0.04),
      hurt: () => { tone(170, 0.15, "sawtooth", 0.035); tone(120, 0.18, "triangle", 0.03, 0.08); },
      checkpoint: () => { tone(520, 0.12); tone(700, 0.16, "sine", 0.035, 0.09); },
      clang: () => tone(630, 0.12, "square", 0.025),
      boss: () => { tone(105, 0.3, "sawtooth", 0.035); tone(78, 0.35, "triangle", 0.04, 0.15); },
      warning: () => { tone(250, 0.11, "square", 0.03); tone(250, 0.11, "square", 0.03, 0.17); },
      charge: () => tone(86, 0.32, "sawtooth", 0.05),
      shieldBreak: () => { tone(620, 0.1, "sine", 0.045); tone(900, 0.18, "sine", 0.04, 0.08); },
      bossHit: () => { tone(125, 0.13, "square", 0.05); tone(480, 0.12, "triangle", 0.035, 0.1); },
      victory: () => { tone(392, 0.16); tone(523, 0.16, "sine", 0.05, 0.13); tone(659, 0.28, "sine", 0.05, 0.26); },
      lose: () => { tone(260, 0.2, "triangle", 0.04); tone(196, 0.3, "triangle", 0.035, 0.16); },
    };
    sounds[name]?.();
  }

  function handleKeyDown(event) {
    if (event.target instanceof HTMLAnchorElement && ["Enter", "Space"].includes(event.code)) {
      if (event.code === "Space" && !event.repeat) {
        event.preventDefault();
        event.target.click();
      }
      return;
    }
    const gameKeys = ["ArrowLeft", "ArrowRight", "ArrowUp", "Space", "KeyA", "KeyD", "KeyW", "KeyF", "KeyJ", "KeyP", "Enter", "KeyR"];
    if (gameKeys.includes(event.code)) event.preventDefault();

    if (game.mode === "choosing") {
      if (event.code === "Tab") {
        const focusable = [...ui.chooser.querySelectorAll("button:not([disabled])")];
        const first = focusable[0]; const last = focusable[focusable.length - 1];
        if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
        return;
      }
      const ids = Object.keys(characters);
      const index = ids.indexOf(selectedCharacter);
      if (["ArrowLeft", "KeyA"].includes(event.code) && !event.repeat) selectCharacter(ids[(index - 1 + ids.length) % ids.length], true);
      if (["ArrowRight", "KeyD"].includes(event.code) && !event.repeat) selectCharacter(ids[(index + 1) % ids.length], true);
      if (["Enter", "Space"].includes(event.code) && !event.repeat) startLevel();
      return;
    }

    if (event.code === "KeyP") {
      if (!event.repeat) togglePause();
      return;
    }
    if (event.code === "KeyR" && !event.repeat && ["playing", "paused"].includes(game.mode)) {
      startLevel();
      return;
    }
    if (["lost", "won"].includes(game.mode) && ["Enter", "Space"].includes(event.code) && !event.repeat) {
      startLevel();
      return;
    }
    controls.keys.add(event.code);
    if (!event.repeat && ["ArrowUp", "KeyW", "Space"].includes(event.code)) queueJump();
    if (!event.repeat && ["KeyF", "KeyJ"].includes(event.code)) triggerAttack();
  }

  function handleKeyUp(event) {
    controls.keys.delete(event.code);
  }

  function bindTouchControls() {
    document.querySelectorAll(".touch-controls button").forEach((button) => {
      const action = button.dataset.action;
      const press = (event) => {
        event.preventDefault();
        try { button.setPointerCapture?.(event.pointerId); } catch { /* Synthetic pointer. */ }
        button.classList.add("is-pressed");
        if (action === "left" || action === "right") controls.touch[action] = true;
        if (action === "jump") queueJump();
        if (action === "attack") triggerAttack();
        canvas.focus({ preventScroll: true });
      };
      const release = (event) => {
        event.preventDefault();
        button.classList.remove("is-pressed");
        if (action === "left" || action === "right") controls.touch[action] = false;
      };
      button.addEventListener("pointerdown", press);
      button.addEventListener("pointerup", release);
      button.addEventListener("pointercancel", release);
      button.addEventListener("lostpointercapture", release);
    });
  }

  function frame(timestamp) {
    const dt = Math.min(0.034, Math.max(0, (timestamp - lastFrame) / 1000));
    lastFrame = timestamp;
    game.visualTime += dt;
    if (game.mode === "playing") update(dt);
    else if (game.mode === "victory") updateVictory(dt);
    else updateRopes(dt);
    draw();
    requestAnimationFrame(frame);
  }

  document.querySelectorAll("#characterSelect3 .character-choice").forEach((button) => {
    button.addEventListener("click", () => selectCharacter(button.dataset.character));
  });
  ui.startButton.addEventListener("click", startLevel);
  ui.chooseButton.addEventListener("click", openCharacterChooser);
  ui.restartButton.addEventListener("click", startLevel);
  ui.chooseAgainButton.addEventListener("click", openCharacterChooser);
  window.addEventListener("keydown", handleKeyDown, { passive: false });
  window.addEventListener("keyup", handleKeyUp);
  window.addEventListener("blur", clearControls);
  document.addEventListener("visibilitychange", () => { if (document.hidden) togglePause(true); });
  bindTouchControls();
  selectCharacter(selectedCharacter);
  updateHud();
  setTimeout(() => document.querySelector(`#characterSelect3 [data-character="${selectedCharacter}"]`)?.focus({ preventScroll: true }), 120);

  const testApi = Object.freeze({
    version: "1.0.1",
    snapshot: () => ({
      mode: game.mode,
      selectedCharacter,
      player: {
        x: Math.round(game.player.x), y: Math.round(game.player.y),
        vx: Math.round(game.player.vx), vy: Math.round(game.player.vy),
        health: game.health, grounded: game.player.grounded, ropeId: game.player.ropeId,
      },
      coins: game.collectedCoins,
      diamonds: game.collectedDiamonds,
      enemiesAlive: game.enemies.filter((enemy) => enemy.alive).length,
      checkpoint: game.checkpointIndex,
      ropes: game.ropes.map((rope) => ({ id: rope.id, angle: Number(rope.angle.toFixed(2)), velocity: Number(rope.velocity.toFixed(2)) })),
      boss: {
        active: game.boss.active, state: game.boss.state, health: game.boss.health,
        shield: game.boss.shield, plateActive: game.boss.plate.active,
        cowState: game.boss.cow.state, cowX: Math.round(game.boss.cow.x),
      },
    }),
    selfCheck: () => ({
      characterCount: Object.keys(characters).length === 4,
      ropeCount: ropeBlueprints.length === 3,
      coinCount: coinBlueprints.length === TOTAL_COINS,
      diamondCount: diamondBlueprints.length === TOTAL_DIAMONDS,
      enemyCount: enemyBlueprints.length === 7,
      checkpointCount: checkpointBlueprints.length === 5,
      hasBossArena: staticPlatforms.some((platform) => platform.x === ARENA_START),
      cowIsWhite: palette.cow === "#f7f3e7",
      bossIsBrown: palette.bossSkin === "#8b5a3c",
      jacketIsGray: palette.jacket === "#66737d",
      hasMainMenu: document.querySelector('a[href="index.html"]') !== null,
    }),
  });
  Object.defineProperty(window, "__MINE_GAME__", { value: testApi, configurable: false });

  if (new URLSearchParams(location.search).has("qa")) {
    const qaApi = Object.freeze({
      selectCharacter: (id) => { selectCharacter(id); return testApi.snapshot(); },
      start: () => { startLevel(); return testApi.snapshot(); },
      startAtBoss: () => {
        startLevel();
        Object.assign(game.player, { x: ARENA_START + 55, y: 392, vx: 0, vy: 0, grounded: true, ropeId: null });
        game.checkpointIndex = checkpointBlueprints.length - 1;
        beginBossFight();
        updateHud();
        return testApi.snapshot();
      },
    });
    Object.defineProperty(window, "__MINE_GAME_QA__", { value: qaApi, configurable: false });
  }

  requestAnimationFrame(frame);
})();
