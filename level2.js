(() => {
  "use strict";

  const canvas = document.querySelector("#level2Canvas");
  const ctx = canvas.getContext("2d");

  if (!ctx) throw new Error("Canvas 2D is not supported in this browser.");

  const WIDTH = 960;
  const HEIGHT = 540;
  const WORLD_WIDTH = 4200;
  const ARENA_START = 3180;
  const MAX_HEALTH = 5;
  const TOTAL_COINS = 18;
  const GRAVITY = 1900;
  const MOVE_SPEED = 285;
  const JUMP_SPEED = 760;

  const palette = Object.freeze({
    ink: "#18354a",
    deep: "#10293a",
    paper: "#fff7dd",
    brass: "#f3bd4f",
    brassDark: "#a96b20",
    copper: "#cf7443",
    copperDark: "#87483e",
    teal: "#147d7e",
    mint: "#a8eee0",
    berry: "#c93d63",
    sky: "#8bd7dd",
  });

  const characters = Object.freeze({
    puss: {
      name: "Кот в сапогах",
      resultVerb: "собрал",
      description: "Отважно держит шляпу и готовит штангу.",
      fur: "#ee8b3f",
      light: "#ffc06a",
      outfit: "#147d7e",
      accent: "#5b315d",
      type: "cat",
      accessory: "hat",
    },
    noir: {
      name: "Чёрная кошка",
      resultVerb: "собрала",
      description: "Бесшумно приседает перед точным прыжком.",
      fur: "#25343e",
      light: "#4d616b",
      outfit: "#c93d63",
      accent: "#f3bd4f",
      type: "cat",
      accessory: "scarf",
    },
    dog: {
      name: "Серая собачка",
      resultVerb: "собрала",
      description: "Весело машет хвостом и не боится высоты.",
      fur: "#88949d",
      light: "#c1c9c8",
      outfit: "#d58b3d",
      accent: "#147d7e",
      type: "dog",
      accessory: "collar",
    },
    kitten: {
      name: "Белый котёнок",
      resultVerb: "собрал",
      description: "Собирается с духом и пружинисто подпрыгивает.",
      fur: "#f7f3e7",
      light: "#ffffff",
      outfit: "#4f9db1",
      accent: "#c93d63",
      type: "cat",
      accessory: "bow",
    },
  });

  const staticPlatforms = Object.freeze([
    { x: 0, y: 430, w: 520, tone: 0 },
    { x: 900, y: 380, w: 310, tone: 1 },
    { x: 1680, y: 340, w: 300, tone: 2 },
    { x: 2450, y: 400, w: 310, tone: 0 },
    { x: 3180, y: 450, w: 1020, tone: 1 },
  ]);

  const gearBlueprints = Object.freeze([
    { id: "g1", cx: 690, cy: 360, r: 118, teeth: 10, speed: 0.42, direction: 1, tone: 0 },
    { id: "g2", cx: 1440, cy: 335, r: 148, teeth: 12, speed: 0.34, direction: -1, tone: 1 },
    { id: "g3", cx: 2220, cy: 365, r: 132, teeth: 10, speed: 0.46, direction: 1, tone: 2 },
    { id: "g4", cx: 2930, cy: 350, r: 152, teeth: 12, speed: 0.31, direction: -1, tone: 0 },
  ]);

  const checkpointBlueprints = Object.freeze([
    { threshold: 0, x: 105, y: 372 },
    { threshold: 920, x: 950, y: 322 },
    { threshold: 1700, x: 1725, y: 282 },
    { threshold: 2470, x: 2500, y: 342 },
    { threshold: 3200, x: 3235, y: 392 },
  ]);

  const coinBlueprints = Object.freeze([
    [180, 376], [310, 350], [455, 370],
    [635, 255], [700, 226], [765, 257],
    [950, 322], [1080, 300],
    [1370, 210], [1440, 175], [1515, 215],
    [1740, 282], [1900, 260],
    [2160, 250], [2240, 225], [2505, 342],
    [2890, 220], [3235, 388],
  ]);

  const enemyBlueprints = Object.freeze([
    { x: 380, ground: 430, min: 320, max: 480, dir: -1 },
    { x: 1040, ground: 380, min: 950, max: 1170, dir: 1 },
    { x: 1830, ground: 340, min: 1720, max: 1940, dir: -1 },
    { x: 2580, ground: 400, min: 2500, max: 2710, dir: 1 },
  ]);

  const bears = Object.freeze([
    { x: 3715, y: 350, w: 72, h: 100, name: "Мишутка", color: "#b87745" },
    { x: 3835, y: 330, w: 86, h: 120, name: "Медведица", color: "#9b6545" },
    { x: 3970, y: 305, w: 102, h: 145, name: "Медведь", color: "#77503f" },
  ]);

  const ui = {
    health: document.querySelector("#level2Health"),
    coins: document.querySelector("#level2Coins"),
    bossHud: document.querySelector("#bearBossHud"),
    bossState: document.querySelector("#bearBossState"),
    bossTrack: document.querySelector(".bear-track"),
    bossBar: document.querySelector("#bearBossBar"),
    message: document.querySelector("#level2Message"),
    chooser: document.querySelector("#characterSelect"),
    chooserTitle: document.querySelector("#characterSelectTitle"),
    selectedName: document.querySelector("#selectedCharacterName"),
    selectedDescription: document.querySelector("#selectedCharacterDescription"),
    selectedHeader: document.querySelector("#selectedHeroHeader"),
    startButton: document.querySelector("#level2StartButton"),
    chooseButton: document.querySelector("#chooseCharacterButton"),
    result: document.querySelector("#level2ResultCurtain"),
    resultEyebrow: document.querySelector("#level2ResultEyebrow"),
    resultTitle: document.querySelector("#level2ResultTitle"),
    resultText: document.querySelector("#level2ResultText"),
    nextTeaser: document.querySelector("#level3Teaser"),
    nextLevelButton: document.querySelector("#level3ContinueButton"),
    restartButton: document.querySelector("#level2RestartButton"),
    chooseAgainButton: document.querySelector("#chooseAgainButton"),
    pauseBadge: document.querySelector("#level2PauseBadge"),
  };

  const controls = {
    keys: new Set(),
    touch: { left: false, right: false },
  };

  let selectedCharacter = readSavedCharacter();
  let attackSerial = 0;
  let audioContext = null;
  let lastFrame = performance.now();
  let game = createGame("choosing");

  function readSavedCharacter() {
    try {
      const saved = localStorage.getItem("puss-gear-character");
      if (saved && characters[saved]) return saved;
    } catch {
      // Storage can be unavailable for local files; the default remains usable.
    }
    return "puss";
  }

  function saveCharacter(id) {
    try {
      localStorage.setItem("puss-gear-character", id);
    } catch {
      // The selection still works for the current session.
    }
  }

  function createPlayer() {
    return {
      x: 105,
      y: 372,
      w: 42,
      h: 58,
      vx: 0,
      vy: 0,
      facing: 1,
      grounded: true,
      rideId: null,
      coyote: 0.1,
      jumpBuffer: 0,
      attackTimer: 0,
      attackCooldown: 0,
      invulnerable: 0,
      previousBottom: 430,
      walkPhase: 0,
    };
  }

  function createEnemy(blueprint, index) {
    return {
      id: `beetle-${index}`,
      x: blueprint.x,
      y: blueprint.ground - 34,
      w: 42,
      h: 34,
      ground: blueprint.ground,
      min: blueprint.min,
      max: blueprint.max,
      dir: blueprint.dir,
      speed: 58 + index * 6,
      alive: true,
      phase: index * 1.3,
      lastHitSerial: -1,
    };
  }

  function createBoss() {
    return {
      active: false,
      state: "dormant",
      timer: 0,
      health: 3,
      shield: true,
      activeBear: 0,
      defeated: [false, false, false],
      targetX: 3440,
      slamApplied: false,
      cauldronReady: true,
      lastCauldronSerial: -1,
    };
  }

  function createGame(mode = "playing") {
    const gears = gearBlueprints.map((gear, index) => ({ ...gear, angle: index * 0.63, previousAngle: index * 0.63 }));
    return {
      mode,
      time: 0,
      visualTime: 0,
      camera: 0,
      health: MAX_HEALTH,
      collectedCoins: 0,
      checkpointIndex: 0,
      player: createPlayer(),
      coins: coinBlueprints.map(([x, y], index) => ({ x, y, index, collected: false })),
      enemies: enemyBlueprints.map(createEnemy),
      gears,
      dynamicPlatforms: buildDynamicPlatforms(gears, false),
      previousDynamicPlatforms: buildDynamicPlatforms(gears, false),
      boss: createBoss(),
      particles: [],
      messageTimer: 0,
      shake: 0,
      victoryTimer: 0,
    };
  }

  function selectCharacter(id, focusChoice = false) {
    if (!characters[id]) return;
    selectedCharacter = id;
    saveCharacter(id);

    document.querySelectorAll(".character-choice").forEach((button) => {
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
    ensureAudio();
    playSound("start");
    updateHud();
    showMessage("Ждите удобный зубец и не спешите на вращающихся шестерёнках!", 3);
    canvas.focus({ preventScroll: true });
  }

  function openCharacterChooser() {
    clearControls();
    game.mode = "choosing";
    ui.pauseBadge.hidden = true;
    ui.result.classList.remove("is-visible");
    ui.result.hidden = true;
    ui.chooser.removeAttribute("aria-hidden");
    ui.chooser.classList.add("is-visible");
    setTimeout(() => {
      document.querySelector(`.character-choice[data-character="${selectedCharacter}"]`)?.focus({ preventScroll: true });
    }, 180);
  }

  function showResult(won) {
    clearControls();
    ui.result.hidden = false;
    ui.resultEyebrow.textContent = won ? "Шестерёнки пройдены" : "Башня подождёт";
    ui.resultTitle.textContent = won ? "Все снова друзья!" : "Попробуем ещё раз?";
    ui.resultText.textContent = won
      ? `${characters[selectedCharacter].name} ${characters[selectedCharacter].resultVerb} ${game.collectedCoins} из ${TOTAL_COINS} монет. Медведи убрали щиты, а девочка пригласила всех пить чай.`
      : `${characters[selectedCharacter].name} ${characters[selectedCharacter].resultVerb} ${game.collectedCoins} из ${TOTAL_COINS} монет. Контрольные точки помогут быстро вернуться к механизму.`;
    ui.nextTeaser.hidden = !won;
    ui.restartButton.textContent = won ? "Повторить уровень" : "Вернуться в башню";
    requestAnimationFrame(() => ui.result.classList.add("is-visible"));
    setTimeout(() => (won ? ui.nextLevelButton : ui.restartButton).focus({ preventScroll: true }), 220);
  }

  function completeLevel() {
    if (game.mode !== "playing") return;
    game.mode = "victory";
    game.victoryTimer = 1.55;
    game.player.vx = 0;
    game.player.vy = 0;
    game.boss.state = "defeated";
    game.boss.shield = false;
    burst(3890, 325, palette.brass, 34, 250);
    burst(3600, 360, palette.mint, 24, 210);
    playSound("victory");
    showMessage("Пар рассеялся — медведи смеются и убирают щиты!", 2.4);
  }

  function endGame() {
    if (["lost", "won"].includes(game.mode)) return;
    game.mode = "lost";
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
    if (game.mode === "playing") game.player.jumpBuffer = 0.14;
  }

  function triggerAttack() {
    if (game.mode !== "playing") return;
    const player = game.player;
    if (player.attackCooldown > 0) return;
    player.attackTimer = 0.27;
    player.attackCooldown = 0.3;
    attackSerial += 1;
    playSound("swing");
  }

  function isDown(...codes) {
    return codes.some((code) => controls.keys.has(code));
  }

  function update(dt) {
    game.time += dt;
    updateGears(dt);
    updatePlayer(dt);
    updateCoins();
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
    if (Math.random() < dt * 15) {
      const colors = [palette.brass, palette.mint, palette.copper, palette.paper];
      const particle = makeParticle(game.camera + 100 + Math.random() * 760, -10, colors[Math.floor(Math.random() * colors.length)], 7);
      particle.vy = 80 + Math.random() * 100;
      particle.gravity = 45;
      particle.life = 2.2;
      particle.maxLife = 2.2;
      game.particles.push(particle);
    }
    if (game.victoryTimer <= 0) {
      game.mode = "won";
      showResult(true);
    }
  }

  function updateGears(dt) {
    game.previousDynamicPlatforms = buildDynamicPlatforms(game.gears, false);
    for (const gear of game.gears) {
      gear.previousAngle = gear.angle;
      gear.angle += gear.speed * gear.direction * dt;
    }
    game.dynamicPlatforms = buildDynamicPlatforms(game.gears, false);

    const player = game.player;
    if (!player.rideId) return;
    const previous = game.previousDynamicPlatforms.find((platform) => platform.id === player.rideId);
    const current = game.dynamicPlatforms.find((platform) => platform.id === player.rideId);
    if (previous && current) {
      player.x += current.x - previous.x;
      player.y += current.y - previous.y;
    }
  }

  function buildDynamicPlatforms(gears, previous) {
    const platforms = [];
    for (const gear of gears) {
      const angle = previous ? gear.previousAngle : gear.angle;
      const topY = gear.cy - gear.r * 0.66 + Math.sin(angle * 2) * 3;
      platforms.push({
        id: `${gear.id}-top`,
        x: gear.cx - gear.r * 0.56,
        y: topY,
        w: gear.r * 1.12,
        h: 12,
        gearId: gear.id,
      });

      for (let index = 0; index < gear.teeth; index += 1) {
        const toothAngle = angle + (Math.PI * 2 * index) / gear.teeth;
        const distance = gear.r + 14;
        const x = gear.cx + Math.cos(toothAngle) * distance - 25;
        const y = gear.cy + Math.sin(toothAngle) * distance - 7;
        platforms.push({
          id: `${gear.id}-tooth-${index}`,
          x,
          y,
          w: 50,
          h: 14,
          gearId: gear.id,
          tooth: true,
        });
      }
    }
    return platforms;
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

    if (player.grounded) player.coyote = 0.11;
    else player.coyote = Math.max(0, player.coyote - dt);

    if (player.jumpBuffer > 0 && player.coyote > 0) {
      player.vy = -JUMP_SPEED;
      player.grounded = false;
      player.rideId = null;
      player.coyote = 0;
      player.jumpBuffer = 0;
      burst(player.x + player.w / 2, player.y + player.h, "#ddc58d", 5, 80);
      playSound("jump");
    }

    const acceleration = player.grounded ? 1850 : 1120;
    const target = direction * MOVE_SPEED * (player.attackTimer > 0 ? 0.72 : 1);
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
    player.rideId = null;

    let landing = null;
    const allPlatforms = [
      ...staticPlatforms.map((platform, index) => ({ ...platform, id: `static-${index}`, static: true })),
      ...game.dynamicPlatforms,
    ];

    for (const platform of allPlatforms) {
      const previousDynamic = game.previousDynamicPlatforms.find((item) => item.id === platform.id);
      const riseAllowance = previousDynamic ? Math.abs(platform.y - previousDynamic.y) + 5 : 5;
      const overlapsX = player.x + player.w > platform.x + 4 && player.x < platform.x + platform.w - 4;
      const crossedTop = player.previousBottom <= platform.y + riseAllowance && player.y + player.h >= platform.y;
      if (overlapsX && crossedTop && player.vy >= -80 && (!landing || platform.y < landing.y)) landing = platform;
    }

    if (landing) {
      player.y = landing.y - player.h;
      player.vy = 0;
      player.grounded = true;
      player.rideId = landing.static ? null : landing.id;
    }

    const minX = game.boss.active ? ARENA_START + 18 : 0;
    player.x = clamp(player.x, minX, WORLD_WIDTH - player.w - 12);
    updateCheckpoint();

    if (player.y > HEIGHT + 120) {
      loseHealthToFall();
      return;
    }

    if (player.attackTimer > 0.08) resolveAttackHits();
  }

  function updateCheckpoint() {
    const previousCheckpoint = game.checkpointIndex;
    for (let index = game.checkpointIndex + 1; index < checkpointBlueprints.length; index += 1) {
      if (game.player.x >= checkpointBlueprints[index].threshold) game.checkpointIndex = index;
    }
    if (game.checkpointIndex > previousCheckpoint) {
      game.health = Math.min(MAX_HEALTH, game.health + 1);
      playSound("coin");
      showMessage("Контрольный флажок! Механизм вернул одну силу.", 1.8);
    }
  }

  function loseHealthToFall() {
    game.health -= 1;
    playSound("hurt");
    if (game.health <= 0) {
      updateHud();
      endGame();
      return;
    }
    const checkpoint = checkpointBlueprints[game.checkpointIndex];
    Object.assign(game.player, {
      x: checkpoint.x,
      y: checkpoint.y,
      vx: 0,
      vy: 0,
      grounded: true,
      rideId: null,
      invulnerable: 1.5,
    });
    showMessage("Механизм подхватил героя и вернул к последнему флажку.", 2.2);
    updateHud();
  }

  function hurtPlayer(sourceX, text) {
    const player = game.player;
    if (player.invulnerable > 0 || game.mode !== "playing") return false;
    game.health -= 1;
    player.invulnerable = 1.5;
    player.vy = -470;
    player.vx = player.x + player.w / 2 < sourceX ? -250 : 250;
    player.rideId = null;
    burst(player.x + player.w / 2, player.y + 20, palette.berry, 9, 160);
    playSound("hurt");
    showMessage(text, 1.8);
    updateHud();
    if (game.health <= 0) endGame();
    return true;
  }

  function updateCoins() {
    const player = game.player;
    for (const coin of game.coins) {
      if (coin.collected) continue;
      const dx = player.x + player.w / 2 - coin.x;
      const dy = player.y + player.h / 2 - coin.y;
      if (dx * dx + dy * dy < 35 * 35) {
        coin.collected = true;
        game.collectedCoins += 1;
        burst(coin.x, coin.y, palette.brass, 9, 145);
        playSound("coin");
        if (game.collectedCoins === TOTAL_COINS) showMessage("Все башенные монеты собраны!", 2.2);
      }
    }
  }

  function updateEnemies(dt) {
    const player = game.player;
    for (const enemy of game.enemies) {
      if (!enemy.alive) continue;
      enemy.x += enemy.dir * enemy.speed * dt;
      if (enemy.x <= enemy.min) {
        enemy.x = enemy.min;
        enemy.dir = 1;
      } else if (enemy.x + enemy.w >= enemy.max) {
        enemy.x = enemy.max - enemy.w;
        enemy.dir = -1;
      }
      enemy.y = enemy.ground - enemy.h + Math.sin(game.time * 7 + enemy.phase) * 1.5;
      if (!rectsOverlap(player, enemy)) continue;

      const stomped = player.vy > 120 && player.previousBottom <= enemy.y + 11;
      if (stomped) {
        defeatEnemy(enemy);
        player.y = enemy.y - player.h;
        player.vy = -500;
      } else {
        hurtPlayer(enemy.x + enemy.w / 2, "Заводной жук щёлкнул клешнями!");
      }
    }
  }

  function defeatEnemy(enemy) {
    if (!enemy.alive) return;
    enemy.alive = false;
    burst(enemy.x + enemy.w / 2, enemy.y + enemy.h / 2, palette.brass, 11, 180);
    playSound("hit");
  }

  function resolveAttackHits() {
    const player = game.player;
    const box = {
      x: player.facing > 0 ? player.x + player.w - 4 : player.x - 78,
      y: player.y + 10,
      w: 82,
      h: 46,
    };

    for (const enemy of game.enemies) {
      if (!enemy.alive || enemy.lastHitSerial === attackSerial) continue;
      if (rectsOverlap(box, enemy)) {
        enemy.lastHitSerial = attackSerial;
        defeatEnemy(enemy);
      }
    }

    const boss = game.boss;
    if (!boss.active || boss.state === "defeated") return;

    const cauldron = { x: 3400, y: 388, w: 72, h: 62 };
    if (rectsOverlap(box, cauldron) && boss.lastCauldronSerial !== attackSerial) {
      boss.lastCauldronSerial = attackSerial;
      if (boss.cauldronReady && !["steamWarn", "vulnerable", "hurt"].includes(boss.state)) {
        activateCauldron();
      } else {
        playSound("clang");
        showMessage("Котелку нужно немного остыть.", 1.3);
      }
      return;
    }

    if (bears.some((bear) => rectsOverlap(box, bear))) {
      playSound("clang");
      showMessage(boss.shield ? "Ложки-щиты звенят. Сначала включите пар котелка!" : "Штанга не нужна — прыгайте на подсвеченного медведя сверху!", 1.7);
    }
  }

  function beginBossFight() {
    const boss = game.boss;
    boss.active = true;
    boss.state = "intro";
    boss.timer = 1.3;
    boss.shield = true;
    boss.cauldronReady = true;
    game.health = MAX_HEALTH;
    game.checkpointIndex = checkpointBlueprints.length - 1;
    game.player.x = Math.max(game.player.x, ARENA_START + 18);
    showMessage("Три медведя закрылись ложками-щитами. Девочка показывает на котелок!", 3.2);
    playSound("boss");
  }

  function activateCauldron() {
    const boss = game.boss;
    boss.cauldronReady = false;
    boss.state = "steamWarn";
    boss.timer = 0.85;
    boss.shield = true;
    boss.slamApplied = true;
    burst(3436, 392, palette.mint, 16, 150);
    playSound("steam");
    showMessage("Котелок загудел! Отойдите от пара и готовьтесь к прыжку.", 2);
  }

  function beginBearWindup() {
    const boss = game.boss;
    boss.state = "windup";
    boss.timer = 1.25;
    boss.targetX = clamp(game.player.x + game.player.w / 2 + game.player.vx * 0.2, ARENA_START + 80, WORLD_WIDTH - 100);
    boss.slamApplied = false;
    playSound("warning");
    showMessage("Медведь поднимает лапы — уходите с медной метки!", 1.5);
  }

  function updateBoss(dt) {
    const boss = game.boss;
    const player = game.player;
    if (!boss.active && player.x > ARENA_START + 30) beginBossFight();
    if (!boss.active) return;

    boss.timer = Math.max(0, boss.timer - dt);

    if (boss.state === "intro" && boss.timer <= 0) {
      boss.state = "shielded";
      boss.timer = 1.4;
    } else if (boss.state === "shielded" && boss.timer <= 0) {
      beginBearWindup();
    } else if (boss.state === "windup" && boss.timer <= 0) {
      boss.state = "slam";
      boss.timer = 0.32;
      boss.slamApplied = false;
      game.shake = 0.3;
      playSound("slam");
    } else if (boss.state === "slam") {
      if (!boss.slamApplied) {
        boss.slamApplied = true;
        const center = player.x + player.w / 2;
        const inZone = Math.abs(center - boss.targetX) < 88;
        const low = player.y + player.h > 345;
        if (inZone && low) hurtPlayer(boss.targetX, "Лапы ударили по отмеченной площадке!");
        burst(boss.targetX, 442, palette.copper, 18, 225);
      }
      if (boss.timer <= 0) {
        boss.state = "shielded";
        boss.timer = 1.25;
        boss.cauldronReady = true;
      }
    } else if (boss.state === "steamWarn" && boss.timer <= 0) {
      boss.state = "vulnerable";
      boss.timer = 4.2;
      boss.shield = false;
      showMessage(`${bears[boss.activeBear].name} чихает от пара! Прыгайте сверху, пока кружатся звёзды.`, 2.4);
      playSound("shieldBreak");
    } else if (boss.state === "vulnerable" && boss.timer <= 0) {
      boss.state = "shielded";
      boss.timer = 0.8;
      boss.shield = true;
      boss.cauldronReady = true;
      showMessage("Пар рассеялся. Снова ударьте штангой по котелку.", 1.8);
    } else if (boss.state === "hurt" && boss.timer <= 0) {
      boss.state = "shielded";
      boss.timer = 1;
      boss.shield = true;
      boss.cauldronReady = true;
    }

    resolveBearCollision();
  }

  function resolveBearCollision() {
    const boss = game.boss;
    if (boss.activeBear >= bears.length) return;
    const player = game.player;
    const bear = bears[boss.activeBear];
    if (!rectsOverlap(player, bear)) return;

    const crossedHead = player.vy > 120 && player.previousBottom <= bear.y + 24 && player.y + player.h >= bear.y;
    if (crossedHead) {
      player.y = bear.y - player.h;
      player.vy = -610;
      if (boss.state === "vulnerable" && !boss.shield) {
        calmBear();
      } else {
        burst(player.x + player.w / 2, player.y + player.h, palette.brass, 10, 170);
        playSound("clang");
        showMessage("Щит-ложка оттолкнул героя. Нужен пар котелка!", 1.7);
      }
      return;
    }

    if (boss.state === "vulnerable" && !boss.shield) return;
    const leftSide = player.x + player.w / 2 < bear.x + bear.w / 2;
    player.x = leftSide ? bear.x - player.w - 3 : bear.x + bear.w + 3;
    player.vx = leftSide ? -170 : 170;
  }

  function calmBear() {
    const boss = game.boss;
    boss.defeated[boss.activeBear] = true;
    boss.health -= 1;
    boss.activeBear += 1;
    boss.state = boss.health > 0 ? "hurt" : "defeated";
    boss.timer = 0.85;
    boss.shield = false;
    game.health = Math.min(MAX_HEALTH, game.health + 1);
    game.shake = 0.2;
    burst(game.player.x + game.player.w / 2, game.player.y + game.player.h, palette.brass, 20, 245);
    playSound("bossHit");
    if (boss.health <= 0) completeLevel();
    else showMessage(`Точный прыжок! +1 сила. Осталось медведей: ${boss.health}.`, 2.1);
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

  function makeParticle(x, y, color, size = 5) {
    return {
      x, y, color, size,
      vx: 0, vy: 0, gravity: 420,
      life: 0.8, maxLife: 0.8,
      rotation: Math.random() * Math.PI,
      spin: (Math.random() - 0.5) * 8,
    };
  }

  function burst(x, y, color, amount = 8, force = 140) {
    for (let index = 0; index < amount; index += 1) {
      const angle = (Math.PI * 2 * index) / amount + Math.random() * 0.45;
      const speed = force * (0.45 + Math.random() * 0.65);
      const particle = makeParticle(x, y, color, 3 + Math.random() * 5);
      particle.vx = Math.cos(angle) * speed;
      particle.vy = Math.sin(angle) * speed - 60;
      game.particles.push(particle);
    }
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

  function bossStateLabel() {
    const boss = game.boss;
    const labels = {
      intro: "показывают щиты-ложки",
      shielded: "котелок готов · ударьте F",
      windup: "медная метка · уклоняйтесь",
      slam: "тяжёлый хлопок",
      steamWarn: "котелок набирает пар",
      vulnerable: "щит снят · прыгайте сверху",
      hurt: "один медведь успокоился",
      defeated: "все снова друзья",
    };
    return labels[boss.state] || "защита котелка";
  }

  function updateHud() {
    ui.health.textContent = "♥".repeat(Math.max(0, game.health)) + "♡".repeat(Math.max(0, MAX_HEALTH - game.health));
    ui.health.setAttribute("aria-label", `${game.health} из ${MAX_HEALTH} единиц здоровья`);
    ui.coins.textContent = `${game.collectedCoins} / ${TOTAL_COINS}`;
    ui.bossHud.hidden = !game.boss.active;
    ui.bossState.textContent = bossStateLabel();
    ui.bossBar.style.transform = `scaleX(${Math.max(0, game.boss.health) / 3})`;
    ui.bossTrack.setAttribute("aria-valuenow", String(Math.max(0, game.boss.health)));
  }

  function draw() {
    ctx.save();
    if (game.shake > 0) {
      const force = game.shake * 14;
      ctx.translate((Math.random() - 0.5) * force, (Math.random() - 0.5) * force);
    }
    drawBackground();
    ctx.save();
    ctx.translate(-game.camera, 0);
    drawBackgroundMechanisms();
    drawGears();
    drawStaticPlatforms();
    drawCoins();
    drawEnemies();
    if (game.boss.active) drawBossArena();
    drawPlayer();
    drawParticles();
    ctx.restore();
    drawVignette();
    ctx.restore();
  }

  function drawBackground() {
    const gradient = ctx.createLinearGradient(0, 0, 0, HEIGHT);
    gradient.addColorStop(0, "#66bdca");
    gradient.addColorStop(0.55, "#b7ddc9");
    gradient.addColorStop(1, "#e8bd78");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    const shift = (game.camera * 0.12) % 190;
    ctx.save();
    ctx.translate(-shift, 0);
    for (let index = -1; index < 7; index += 1) {
      const x = index * 190;
      const height = 125 + (index % 3) * 36;
      ctx.fillStyle = index % 2 ? "#548896" : "#477887";
      ctx.fillRect(x, 335 - height, 138, height + 230);
      ctx.fillStyle = "#315d6b";
      ctx.beginPath();
      ctx.moveTo(x - 6, 335 - height);
      ctx.lineTo(x + 69, 300 - height);
      ctx.lineTo(x + 144, 335 - height);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "rgba(255, 229, 151, 0.72)";
      for (let row = 0; row < 3; row += 1) {
        for (let col = 0; col < 3; col += 1) ctx.fillRect(x + 25 + col * 34, 355 - height + row * 31, 11, 16);
      }
    }
    ctx.restore();

    ctx.strokeStyle = "rgba(24, 53, 74, 0.22)";
    ctx.lineWidth = 10;
    for (let x = 120 - (game.camera * 0.08) % 250; x < WIDTH + 100; x += 250) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + 80, HEIGHT);
      ctx.stroke();
    }
  }

  function drawBackgroundMechanisms() {
    const smallGears = [
      [420, 170, 44], [1180, 155, 55], [1880, 180, 42], [2660, 150, 58], [3330, 175, 48], [4050, 140, 58],
    ];
    for (let index = 0; index < smallGears.length; index += 1) {
      const [x, y, r] = smallGears[index];
      drawSimpleGear(x, y, r, game.visualTime * (index % 2 ? -0.24 : 0.2), "rgba(49, 93, 107, 0.48)", 8);
    }

    ctx.strokeStyle = "rgba(24, 53, 74, 0.55)";
    ctx.lineWidth = 5;
    for (const x of [620, 1435, 2210, 2920, 3610]) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 145);
      ctx.stroke();
      ctx.fillStyle = palette.brassDark;
      ctx.beginPath();
      ctx.arc(x, 154, 10, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawGears() {
    for (const gear of game.gears) {
      const colors = ["#cf7443", "#d5a13d", "#4e8f91"];
      drawSimpleGear(gear.cx, gear.cy, gear.r, gear.angle, colors[gear.tone], gear.teeth);

      const top = game.dynamicPlatforms.find((platform) => platform.id === `${gear.id}-top`);
      ctx.strokeStyle = palette.paper;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(top.x + 9, top.y);
      ctx.lineTo(top.x + top.w - 9, top.y);
      ctx.stroke();

      ctx.fillStyle = palette.deep;
      ctx.font = "900 12px Trebuchet MS";
      ctx.textAlign = "center";
      ctx.fillText("ПРЫЖОК", gear.cx, gear.cy + 5);
    }
  }

  function drawSimpleGear(x, y, radius, angle, color, teeth) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.fillStyle = color;
    ctx.strokeStyle = palette.deep;
    ctx.lineWidth = 5;
    for (let index = 0; index < teeth; index += 1) {
      ctx.save();
      ctx.rotate((Math.PI * 2 * index) / teeth);
      ctx.fillRect(radius - 5, -17, 32, 34);
      ctx.strokeRect(radius - 5, -17, 32, 34);
      ctx.restore();
    }
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = "rgba(255, 240, 185, 0.72)";
    ctx.lineWidth = Math.max(8, radius * 0.12);
    for (let spoke = 0; spoke < 6; spoke += 1) {
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos((Math.PI * 2 * spoke) / 6) * radius * 0.76, Math.sin((Math.PI * 2 * spoke) / 6) * radius * 0.76);
      ctx.stroke();
    }
    ctx.fillStyle = palette.paper;
    ctx.strokeStyle = palette.deep;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.24, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  function drawStaticPlatforms() {
    const colors = ["#7f4f50", "#366c78", "#986044"];
    for (const platform of staticPlatforms) {
      ctx.fillStyle = colors[platform.tone];
      ctx.fillRect(platform.x, platform.y + 14, platform.w, HEIGHT - platform.y + 80);

      ctx.fillStyle = palette.brassDark;
      ctx.strokeStyle = palette.deep;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(platform.x - 6, platform.y + 15);
      ctx.lineTo(platform.x + 10, platform.y);
      ctx.lineTo(platform.x + platform.w - 10, platform.y);
      ctx.lineTo(platform.x + platform.w + 6, platform.y + 15);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = palette.paper;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(platform.x + 12, platform.y);
      ctx.lineTo(platform.x + platform.w - 12, platform.y);
      ctx.stroke();

      ctx.fillStyle = "rgba(255, 229, 151, 0.75)";
      for (let x = platform.x + 38; x < platform.x + platform.w - 25; x += 84) {
        ctx.fillRect(x, platform.y + 45, 20, 31);
        ctx.strokeStyle = palette.deep;
        ctx.lineWidth = 3;
        ctx.strokeRect(x, platform.y + 45, 20, 31);
      }
    }
  }

  function drawCoins() {
    for (const coin of game.coins) {
      if (coin.collected) continue;
      const bob = Math.sin(game.visualTime * 4 + coin.index) * 4;
      const scaleX = 0.3 + Math.abs(Math.cos(game.visualTime * 3.2 + coin.index)) * 0.7;
      ctx.save();
      ctx.translate(coin.x, coin.y + bob);
      ctx.scale(scaleX, 1);
      ctx.fillStyle = palette.brass;
      ctx.strokeStyle = palette.brassDark;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, 0, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }

  function drawEnemies() {
    for (const enemy of game.enemies) {
      if (!enemy.alive) continue;
      ctx.save();
      ctx.translate(enemy.x + enemy.w / 2, enemy.y + enemy.h);
      ctx.scale(enemy.dir, 1);
      ctx.fillStyle = "#477c86";
      ctx.strokeStyle = palette.deep;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(0, -15, 20, 14, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = palette.copper;
      ctx.beginPath();
      ctx.arc(14, -18, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = palette.deep;
      ctx.beginPath();
      ctx.arc(18, -20, 2.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = palette.deep;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(-10, -3); ctx.lineTo(-13, 1);
      ctx.moveTo(10, -3); ctx.lineTo(13, 1);
      ctx.stroke();
      ctx.fillStyle = palette.brass;
      ctx.strokeStyle = palette.deep;
      ctx.beginPath();
      ctx.arc(-19, -16, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }

  function drawBossArena() {
    const boss = game.boss;

    if (["windup", "slam"].includes(boss.state)) {
      ctx.save();
      ctx.translate(boss.targetX, 446);
      ctx.fillStyle = boss.state === "slam" ? "rgba(207, 116, 67, 0.7)" : "rgba(207, 116, 67, 0.36)";
      ctx.strokeStyle = palette.paper;
      ctx.lineWidth = 4;
      ctx.setLineDash([12, 8]);
      ctx.beginPath();
      ctx.ellipse(0, 0, 90, 22, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    drawCauldron();
    drawGirl();
    bears.forEach((bear, index) => drawBear(bear, index));

    if (boss.shield && boss.health > 0) {
      ctx.save();
      ctx.strokeStyle = "rgba(243, 189, 79, 0.92)";
      ctx.fillStyle = "rgba(243, 189, 79, 0.1)";
      ctx.lineWidth = 6;
      ctx.setLineDash([18, 10]);
      ctx.beginPath();
      ctx.ellipse(3890, 355, 235, 135, 0, Math.PI, Math.PI * 2);
      ctx.lineTo(4125, 450);
      ctx.lineTo(3655, 450);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }
  }

  function drawCauldron() {
    const boss = game.boss;
    ctx.save();
    ctx.translate(3436, 450);
    ctx.strokeStyle = palette.deep;
    ctx.lineWidth = 5;
    ctx.fillStyle = "#35515b";
    ctx.beginPath();
    ctx.ellipse(0, -30, 38, 30, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = palette.mint;
    ctx.beginPath();
    ctx.ellipse(0, -50, 32, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = palette.deep;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(-24, -10); ctx.lineTo(-31, 0);
    ctx.moveTo(24, -10); ctx.lineTo(31, 0);
    ctx.stroke();

    if (["steamWarn", "vulnerable"].includes(boss.state)) {
      const strength = boss.state === "vulnerable" ? 1 : 0.65;
      for (let index = 0; index < 5; index += 1) {
        const x = Math.sin(game.visualTime * 3 + index) * 20;
        const y = -75 - ((game.visualTime * 45 + index * 25) % 115);
        ctx.fillStyle = `rgba(220, 255, 245, ${0.75 * strength})`;
        ctx.beginPath();
        ctx.arc(x, y, 13 + index * 2, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (boss.cauldronReady) {
      ctx.fillStyle = palette.paper;
      ctx.strokeStyle = palette.deep;
      ctx.lineWidth = 3;
      roundedRectPath(ctx, -42, -105, 84, 27, 7);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = palette.berry;
      ctx.font = "900 13px Trebuchet MS";
      ctx.textAlign = "center";
      ctx.fillText("УДАРЬТЕ F", 0, -87);
    }
    ctx.restore();
  }

  function drawGirl() {
    ctx.save();
    ctx.translate(3590, 368);
    ctx.strokeStyle = palette.deep;
    ctx.lineWidth = 3;
    ctx.fillStyle = "#d67a45";
    ctx.beginPath();
    ctx.moveTo(-16, 0); ctx.lineTo(-27, 55); ctx.lineTo(27, 55); ctx.lineTo(16, 0); ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#f4cda2";
    ctx.beginPath(); ctx.arc(0, -14, 17, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#7b4b3c";
    ctx.beginPath(); ctx.arc(0, -20, 18, Math.PI, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = palette.deep;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(-16, 8); ctx.lineTo(-39, -2 + Math.sin(game.visualTime * 4) * 5);
    ctx.moveTo(16, 8); ctx.lineTo(35, -18);
    ctx.stroke();
    ctx.fillStyle = palette.paper;
    ctx.strokeStyle = palette.deep;
    ctx.lineWidth = 3;
    roundedRectPath(ctx, -43, 57, 86, 18, 5);
    ctx.fill(); ctx.stroke();
    ctx.restore();
  }

  function drawBear(bear, index) {
    const boss = game.boss;
    const calm = boss.defeated[index];
    const active = boss.activeBear === index && boss.state === "vulnerable";
    ctx.save();
    ctx.translate(bear.x + bear.w / 2, bear.y + bear.h);
    if (calm) ctx.translate(0, 8);
    ctx.strokeStyle = palette.deep;
    ctx.lineWidth = 5;
    ctx.fillStyle = bear.color;
    ctx.beginPath();
    ctx.ellipse(0, -bear.h * 0.42, bear.w * 0.46, bear.h * 0.48, 0, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, -bear.h + bear.w * 0.29, bear.w * 0.38, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
    ctx.beginPath();
    ctx.arc(-bear.w * 0.27, -bear.h + 8, bear.w * 0.14, 0, Math.PI * 2);
    ctx.arc(bear.w * 0.27, -bear.h + 8, bear.w * 0.14, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#e5bd91";
    ctx.beginPath();
    ctx.ellipse(0, -bear.h + bear.w * 0.36, bear.w * 0.25, bear.w * 0.18, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = palette.deep;
    ctx.beginPath();
    ctx.arc(-bear.w * 0.12, -bear.h + bear.w * 0.2, 3, 0, Math.PI * 2);
    ctx.arc(bear.w * 0.12, -bear.h + bear.w * 0.2, 3, 0, Math.PI * 2);
    ctx.arc(0, -bear.h + bear.w * 0.34, 4, 0, Math.PI * 2);
    ctx.fill();

    if (!calm && boss.shield) {
      ctx.fillStyle = palette.brass;
      ctx.strokeStyle = palette.deep;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.ellipse(-bear.w * 0.42, -bear.h * 0.43, 15, 30, -0.3, 0, Math.PI * 2);
      ctx.ellipse(bear.w * 0.42, -bear.h * 0.43, 15, 30, 0.3, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
    }

    if (calm) {
      ctx.fillStyle = palette.mint;
      ctx.strokeStyle = palette.deep;
      ctx.lineWidth = 3;
      ctx.fillRect(-13, -34, 26, 21);
      ctx.strokeRect(-13, -34, 26, 21);
    }

    if (active) {
      for (let star = 0; star < 3; star += 1) {
        const angle = game.visualTime * 2.8 + (Math.PI * 2 * star) / 3;
        drawStar(Math.cos(angle) * bear.w * 0.45, -bear.h - 18 + Math.sin(angle) * 8, 8, palette.brass);
      }
    }
    ctx.restore();
  }

  function drawPlayer() {
    const player = game.player;
    if (player.invulnerable > 0 && Math.floor(player.invulnerable * 14) % 2 === 0) return;
    const hero = characters[selectedCharacter];
    ctx.save();
    ctx.translate(player.x + player.w / 2, player.y + player.h);
    ctx.scale(player.facing, 1);
    if (selectedCharacter === "kitten") ctx.scale(0.92, 0.92);
    const run = player.grounded ? Math.sin(player.walkPhase) * Math.min(1, Math.abs(player.vx) / 180) : 0;

    ctx.fillStyle = hero.outfit;
    ctx.strokeStyle = palette.deep;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-12, -43); ctx.lineTo(-29, -29); ctx.lineTo(-18, -12); ctx.lineTo(8, -28); ctx.closePath();
    ctx.fill(); ctx.stroke();

    ctx.fillStyle = hero.accent;
    ctx.beginPath();
    ctx.moveTo(-14, -20); ctx.lineTo(-18 - run * 3, -2); ctx.lineTo(-3 - run * 2, -2); ctx.lineTo(-1, -19); ctx.closePath();
    ctx.moveTo(4, -20); ctx.lineTo(5 + run * 3, -2); ctx.lineTo(20 + run * 2, -2); ctx.lineTo(14, -20); ctx.closePath();
    ctx.fill(); ctx.stroke();

    ctx.fillStyle = hero.fur;
    ctx.beginPath(); ctx.ellipse(0, -31, 17, 23, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = palette.deep;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(-14, -30); ctx.quadraticCurveTo(-28, -18, -26, -4);
    ctx.stroke();

    ctx.fillStyle = hero.light;
    ctx.strokeStyle = palette.deep;
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(0, -54, 19, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

    if (hero.type === "dog") {
      ctx.fillStyle = hero.fur;
      ctx.beginPath();
      ctx.ellipse(-18, -57, 8, 18, 0.45, 0, Math.PI * 2);
      ctx.ellipse(18, -57, 8, 18, -0.45, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
    } else {
      ctx.fillStyle = hero.fur;
      ctx.beginPath();
      ctx.moveTo(-15, -65); ctx.lineTo(-13, -81); ctx.lineTo(-2, -69);
      ctx.moveTo(15, -65); ctx.lineTo(13, -81); ctx.lineTo(3, -69);
      ctx.fill(); ctx.stroke();
    }

    ctx.fillStyle = palette.deep;
    ctx.beginPath();
    ctx.arc(-6, -56, 2.5, 0, Math.PI * 2); ctx.arc(7, -56, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = palette.berry;
    ctx.beginPath(); ctx.arc(1, -49, 2.5, 0, Math.PI * 2); ctx.fill();

    drawHeroAccessory(hero);
    drawBarbell(player);
    ctx.restore();
  }

  function drawHeroAccessory(hero) {
    ctx.strokeStyle = palette.deep;
    ctx.lineWidth = 3;
    if (hero.accessory === "hat") {
      ctx.fillStyle = hero.outfit;
      ctx.beginPath(); ctx.ellipse(-2, -71, 29, 8, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-18, -72); ctx.quadraticCurveTo(-8, -95, 15, -75); ctx.lineTo(17, -69); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = palette.brass;
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(12, -76); ctx.quadraticCurveTo(27, -92, 31, -106); ctx.stroke();
    } else if (hero.accessory === "scarf") {
      ctx.fillStyle = hero.outfit;
      ctx.fillRect(-17, -45, 34, 7); ctx.strokeRect(-17, -45, 34, 7);
    } else if (hero.accessory === "collar") {
      ctx.strokeStyle = hero.accent;
      ctx.lineWidth = 6;
      ctx.beginPath(); ctx.moveTo(-15, -45); ctx.lineTo(15, -45); ctx.stroke();
    } else {
      ctx.fillStyle = hero.accent;
      ctx.beginPath();
      ctx.ellipse(-6, -45, 8, 5, -0.25, 0, Math.PI * 2);
      ctx.ellipse(6, -45, 8, 5, 0.25, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
    }
  }

  function drawBarbell(player) {
    ctx.save();
    if (player.attackTimer > 0) {
      const progress = 1 - player.attackTimer / 0.27;
      ctx.translate(8, -35);
      ctx.rotate(-1.05 + progress * 1.9);
    } else {
      ctx.translate(-16, -37);
      ctx.rotate(-1.35);
    }
    ctx.strokeStyle = "#e2e8e5";
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(-5, 0); ctx.lineTo(54, 0); ctx.stroke();
    ctx.fillStyle = palette.berry;
    ctx.strokeStyle = palette.deep;
    ctx.lineWidth = 3;
    ctx.fillRect(-12, -10, 10, 20); ctx.strokeRect(-12, -10, 10, 20);
    ctx.fillRect(52, -10, 10, 20); ctx.strokeRect(52, -10, 10, 20);
    ctx.restore();
  }

  function drawParticles() {
    for (const particle of game.particles) {
      ctx.save();
      ctx.globalAlpha = clamp(particle.life / particle.maxLife, 0, 1);
      ctx.translate(particle.x, particle.y);
      ctx.rotate(particle.rotation);
      ctx.fillStyle = particle.color;
      ctx.fillRect(-particle.size / 2, -particle.size / 2, particle.size, particle.size);
      ctx.restore();
    }
  }

  function drawVignette() {
    const gradient = ctx.createLinearGradient(0, 0, 0, HEIGHT);
    gradient.addColorStop(0, "rgba(16, 41, 58, 0.1)");
    gradient.addColorStop(0.7, "rgba(16, 41, 58, 0)");
    gradient.addColorStop(1, "rgba(16, 41, 58, 0.16)");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
  }

  function drawStar(x, y, radius, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = color;
    ctx.strokeStyle = palette.deep;
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let point = 0; point < 10; point += 1) {
      const angle = -Math.PI / 2 + (point * Math.PI) / 5;
      const length = point % 2 === 0 ? radius : radius * 0.45;
      const px = Math.cos(angle) * length;
      const py = Math.sin(angle) * length;
      if (point === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.restore();
  }

  function roundedRectPath(context, x, y, width, height, radius) {
    const r = Math.min(radius, width / 2, height / 2);
    context.beginPath();
    context.moveTo(x + r, y);
    context.arcTo(x + width, y, x + width, y + height, r);
    context.arcTo(x + width, y + height, x, y + height, r);
    context.arcTo(x, y + height, x, y, r);
    context.arcTo(x, y, x + width, y, r);
    context.closePath();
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
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, start);
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
    oscillator.connect(gain); gain.connect(audioContext.destination);
    oscillator.start(start); oscillator.stop(start + duration);
  }

  function playSound(name) {
    const sounds = {
      start: () => { tone(330, 0.12); tone(494, 0.16, "sine", 0.04, 0.1); },
      jump: () => tone(330, 0.12, "triangle", 0.035),
      swing: () => tone(175, 0.08, "sawtooth", 0.025),
      coin: () => { tone(740, 0.08); tone(988, 0.12, "sine", 0.035, 0.06); },
      hit: () => tone(220, 0.11, "square", 0.035),
      hurt: () => { tone(170, 0.15, "sawtooth", 0.035); tone(120, 0.18, "triangle", 0.03, 0.08); },
      clang: () => tone(630, 0.12, "square", 0.025),
      boss: () => { tone(110, 0.3, "sawtooth", 0.035); tone(82, 0.35, "triangle", 0.04, 0.15); },
      warning: () => { tone(260, 0.11, "square", 0.03); tone(260, 0.11, "square", 0.03, 0.17); },
      slam: () => tone(72, 0.3, "sawtooth", 0.06),
      steam: () => { tone(420, 0.18, "sine", 0.03); tone(520, 0.25, "sine", 0.03, 0.1); },
      shieldBreak: () => { tone(620, 0.1, "sine", 0.045); tone(820, 0.18, "sine", 0.04, 0.08); },
      bossHit: () => { tone(125, 0.13, "square", 0.05); tone(460, 0.12, "triangle", 0.035, 0.1); },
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
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last?.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first?.focus();
        }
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
    else {
      for (const gear of game.gears) gear.angle += gear.speed * gear.direction * dt * 0.35;
      game.dynamicPlatforms = buildDynamicPlatforms(game.gears, false);
    }
    draw();
    requestAnimationFrame(frame);
  }

  document.querySelectorAll(".character-choice").forEach((button) => {
    button.addEventListener("click", () => selectCharacter(button.dataset.character));
  });
  ui.startButton.addEventListener("click", startLevel);
  ui.chooseButton.addEventListener("click", openCharacterChooser);
  ui.restartButton.addEventListener("click", startLevel);
  ui.chooseAgainButton.addEventListener("click", openCharacterChooser);
  window.addEventListener("keydown", handleKeyDown, { passive: false });
  window.addEventListener("keyup", handleKeyUp);
  window.addEventListener("blur", clearControls);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) togglePause(true);
  });
  bindTouchControls();
  selectCharacter(selectedCharacter);
  updateHud();
  setTimeout(() => {
    document.querySelector(`.character-choice[data-character="${selectedCharacter}"]`)?.focus({ preventScroll: true });
  }, 120);

  const testApi = Object.freeze({
    version: "2.1.0",
    snapshot: () => ({
      mode: game.mode,
      selectedCharacter,
      player: {
        x: Math.round(game.player.x),
        y: Math.round(game.player.y),
        vx: Math.round(game.player.vx),
        vy: Math.round(game.player.vy),
        health: game.health,
        grounded: game.player.grounded,
        rideId: game.player.rideId,
      },
      coins: game.collectedCoins,
      enemiesAlive: game.enemies.filter((enemy) => enemy.alive).length,
      checkpoint: game.checkpointIndex,
      gears: game.gears.map((gear) => ({ id: gear.id, angle: Number(gear.angle.toFixed(2)), speed: gear.speed * gear.direction })),
      boss: {
        active: game.boss.active,
        state: game.boss.state,
        health: game.boss.health,
        shield: game.boss.shield,
        activeBear: game.boss.activeBear,
        cauldronReady: game.boss.cauldronReady,
      },
    }),
    selfCheck: () => ({
      characterCount: Object.keys(characters).length === 4,
      gearCount: gearBlueprints.length === 4,
      allGearsMove: gearBlueprints.every((gear) => gear.speed > 0 && gear.teeth >= 10),
      coinCount: coinBlueprints.length === TOTAL_COINS,
      checkpointCount: checkpointBlueprints.length >= 5,
      bearCount: bears.length === 3,
      hasChooser: document.querySelectorAll(".character-choice").length === 4,
      hasLevelOneReturn: document.querySelector('a[href="index.html"]') !== null,
      hasLevelThreeLink: document.querySelector('a[href="level3.html"]') !== null,
    }),
  });
  Object.defineProperty(window, "__GEAR_GAME__", { value: testApi, configurable: false });

  if (new URLSearchParams(location.search).has("qa")) {
    const qaApi = Object.freeze({
      selectCharacter: (id) => { selectCharacter(id); return testApi.snapshot(); },
      start: () => { startLevel(); return testApi.snapshot(); },
      startAtBoss: () => {
        startLevel();
        Object.assign(game.player, { x: ARENA_START + 50, y: 392, vx: 0, vy: 0, grounded: true, rideId: null });
        game.checkpointIndex = checkpointBlueprints.length - 1;
        beginBossFight();
        updateHud();
        return testApi.snapshot();
      },
    });
    Object.defineProperty(window, "__GEAR_GAME_QA__", { value: qaApi, configurable: false });
  }

  requestAnimationFrame(frame);
})();
