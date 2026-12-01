(() => {
  "use strict";

  const canvas = document.querySelector("#gameCanvas");
  const ctx = canvas.getContext("2d");

  if (!ctx) {
    throw new Error("Canvas 2D is not supported in this browser.");
  }

  const WIDTH = 960;
  const HEIGHT = 540;
  const WORLD_WIDTH = 4300;
  const ARENA_START = 3380;
  const BOSS_GROUND = 450;
  const MAX_HEALTH = 5;
  const MAX_BOSS_HEALTH = 4;
  const GRAVITY = 1900;
  const MOVE_SPEED = 285;
  const JUMP_SPEED = 760;
  const TOTAL_COINS = 18;
  const GUARD_SPAWN_SLOTS = Object.freeze([3600, 3672, 3744, 3816, 3888]);

  const palette = Object.freeze({
    ink: "#18354a",
    deepInk: "#10293a",
    paper: "#fff7dd",
    sky: "#83d9e8",
    paleSky: "#d9f3ed",
    gold: "#ffd05a",
    goldDark: "#c47c1b",
    berry: "#c93d63",
    teal: "#147d7e",
    roof: "#b94f3d",
    roofLight: "#e9784f",
    orange: "#ee8b3f",
    orangeLight: "#ffc06a",
    boot: "#5b315d",
    wolf: "#727b87",
    wolfLight: "#aab1b7",
    shield: "#64d8d0",
  });

  const ui = {
    health: document.querySelector("#healthValue"),
    coins: document.querySelector("#coinValue"),
    bossHud: document.querySelector("#bossHud"),
    bossState: document.querySelector("#bossStateText"),
    bossTrack: document.querySelector(".boss-track"),
    bossBar: document.querySelector("#bossHealthBar"),
    message: document.querySelector("#gameMessage"),
    startCurtain: document.querySelector("#startCurtain"),
    resultCurtain: document.querySelector("#resultCurtain"),
    resultEyebrow: document.querySelector("#resultEyebrow"),
    resultTitle: document.querySelector("#resultTitle"),
    resultText: document.querySelector("#resultText"),
    nextLevel: document.querySelector("#nextLevelTeaser"),
    pauseBadge: document.querySelector("#pauseBadge"),
    startButton: document.querySelector("#startButton"),
    restartButton: document.querySelector("#restartButton"),
    nextLevelButton: document.querySelector(".next-level-button"),
    soundButton: document.querySelector("#soundButton"),
  };

  const controls = {
    keys: new Set(),
    touch: { left: false, right: false },
  };

  const platforms = Object.freeze([
    { x: 0, y: 430, w: 650, tone: 0 },
    { x: 720, y: 390, w: 500, tone: 1 },
    { x: 1290, y: 430, w: 560, tone: 2 },
    { x: 1930, y: 370, w: 520, tone: 0 },
    { x: 2530, y: 430, w: 520, tone: 1 },
    { x: 3120, y: 450, w: 1180, tone: 2 },
    { x: 500, y: 326, w: 120, tone: 2, ledge: true },
    { x: 1040, y: 288, w: 120, tone: 0, ledge: true },
    { x: 1650, y: 320, w: 130, tone: 1, ledge: true },
    { x: 2300, y: 270, w: 105, tone: 2, ledge: true },
    { x: 2860, y: 318, w: 130, tone: 0, ledge: true },
  ]);

  const chimneyBlueprints = Object.freeze([
    { x: 350, ground: 430, height: 70 },
    { x: 820, ground: 390, height: 62 },
    { x: 1790, ground: 430, height: 72 },
    { x: 2050, ground: 370, height: 60 },
    { x: 2660, ground: 430, height: 66 },
  ]);

  const checkpoints = Object.freeze([
    { threshold: 0, x: 110, y: 372 },
    { threshold: 760, x: 790, y: 332 },
    { threshold: 1330, x: 1360, y: 372 },
    { threshold: 1970, x: 2010, y: 312 },
    { threshold: 2570, x: 2610, y: 372 },
    { threshold: 3160, x: 3200, y: 392 },
    { threshold: 3400, x: 3430, y: 392 },
  ]);

  const coinBlueprints = Object.freeze([
    [210, 374], [325, 350], [550, 270],
    [785, 330], [930, 315], [1095, 235],
    [1370, 370], [1530, 340], [1715, 265],
    [2010, 310], [2190, 285], [2350, 220],
    [2605, 370], [2765, 345], [2920, 265],
    [3190, 390], [3290, 370], [3350, 330],
  ]);

  const enemyBlueprints = Object.freeze([
    { x: 455, ground: 430, min: 390, max: 590, dir: -1 },
    { x: 900, ground: 390, min: 800, max: 1120, dir: 1 },
    { x: 1480, ground: 430, min: 1350, max: 1780, dir: -1 },
    { x: 2100, ground: 370, min: 2010, max: 2380, dir: 1 },
    { x: 2680, ground: 430, min: 2600, max: 2990, dir: -1 },
    { x: 3220, ground: 450, min: 3170, max: 3330, dir: 1 },
  ]);

  let audioContext = null;
  let muted = false;
  let attackSerial = 0;
  let lastFrame = performance.now();
  let game = createGame("ready");

  function createPlayer() {
    return {
      x: 110,
      y: 372,
      w: 42,
      h: 58,
      vx: 0,
      vy: 0,
      facing: 1,
      grounded: true,
      coyote: 0.1,
      jumpBuffer: 0,
      attackTimer: 0,
      attackCooldown: 0,
      invulnerable: 0,
      previousBottom: 430,
      walkPhase: 0,
    };
  }

  function createEnemy(blueprint, index, summoned = false) {
    return {
      id: summoned ? `guard-${index}` : `rat-${index}`,
      x: blueprint.x,
      y: blueprint.ground - 38,
      w: 42,
      h: 38,
      ground: blueprint.ground,
      min: blueprint.min,
      max: blueprint.max,
      dir: blueprint.dir || (index % 2 ? -1 : 1),
      speed: summoned ? 52 + (index % 2) * 6 : 54 + (index % 3) * 9,
      alive: true,
      summoned,
      readyDelay: summoned ? 0.45 + index * 0.7 : 0,
      lastHitSerial: -1,
      phase: index * 1.7,
    };
  }

  function createBoss() {
    return {
      x: 3930,
      y: 302,
      w: 118,
      h: 148,
      health: MAX_BOSS_HEALTH,
      active: false,
      state: "dormant",
      timer: 0,
      targetX: 3650,
      shield: false,
      guardsSpawned: false,
      slamDamageDone: false,
      lastBarSerial: -1,
      pulse: 0,
    };
  }

  function createGame(mode) {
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
      enemies: enemyBlueprints.map((item, index) => createEnemy(item, index)),
      boss: createBoss(),
      particles: [],
      messageTimer: 0,
      shake: 0,
      victoryTimer: 0,
      tips: {
        firstEnemy: false,
        bossShield: false,
        bossRecovery: false,
      },
    };
  }

  function startGame() {
    game = createGame("playing");
    attackSerial = 0;
    clearControls();
    hideCurtains();
    ui.pauseBadge.hidden = true;
    ensureAudio();
    playSound("start");
    updateHud();
    showMessage("Вперёд! Собирайте монеты и держите штангу наготове.", 2.6);
    canvas.focus({ preventScroll: true });
  }

  function hideCurtains() {
    ui.startCurtain.classList.remove("is-visible");
    ui.startCurtain.hidden = true;
    ui.resultCurtain.classList.remove("is-visible");
    ui.resultCurtain.hidden = true;
  }

  function showResult(won) {
    clearControls();
    ui.resultCurtain.hidden = false;
    ui.resultEyebrow.textContent = won ? "Маршрут пройден" : "Кот отряхнул шляпу";
    ui.resultTitle.textContent = won ? "Город спасён!" : "Попробуем ещё раз?";
    ui.resultText.textContent = won
      ? `Волк побеждён, а Кот собрал ${game.collectedCoins} из ${TOTAL_COINS} монет. Можно вернуться и найти остальные.`
      : `Кот собрал ${game.collectedCoins} из ${TOTAL_COINS} монет. Контрольные точки уже известны — следующий забег будет ещё ловчее.`;
    ui.nextLevel.hidden = !won;
    ui.restartButton.textContent = won ? "Сыграть ещё раз" : "Вернуться на крыши";
    requestAnimationFrame(() => ui.resultCurtain.classList.add("is-visible"));
    setTimeout(() => {
      const target = won ? ui.nextLevelButton : ui.restartButton;
      target?.focus({ preventScroll: true });
    }, 250);
  }

  function endGame() {
    if (game.mode === "lost" || game.mode === "won") return;
    game.mode = "lost";
    playSound("lose");
    showResult(false);
  }

  function completeLevel() {
    if (game.mode !== "playing") return;
    game.mode = "victory";
    game.victoryTimer = 1.65;
    game.boss.state = "defeated";
    game.boss.shield = false;
    game.player.vx = 0;
    game.player.vy = 0;
    burst(game.boss.x + game.boss.w / 2, game.boss.y + 45, palette.gold, 34, 260);
    burst(game.boss.x + 20, game.boss.y + 80, "#73d8cc", 24, 220);
    playSound("victory");
    showMessage("Фирменный прыжок! Волк сдаётся!", 2.2);
    updateHud();
  }

  function togglePause(forcePause = false) {
    if (forcePause && game.mode === "playing") {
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

  function clearControls() {
    controls.keys.clear();
    controls.touch.left = false;
    controls.touch.right = false;
    document.querySelectorAll(".touch-controls button").forEach((button) => {
      button.classList.remove("is-pressed");
    });
  }

  function queueJump() {
    if (game.mode === "playing") {
      game.player.jumpBuffer = 0.14;
    }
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

  function updateGame(dt) {
    game.time += dt;
    updatePlayer(dt);
    updateCoins();
    updateEnemies(dt);
    updateBoss(dt);
    updateParticles(dt);
    updateCamera(dt);
    updateMessage(dt);

    if (game.shake > 0) {
      game.shake = Math.max(0, game.shake - dt);
    }

    updateHud();
  }

  function updateVictory(dt) {
    game.time += dt;
    game.victoryTimer -= dt;
    updateParticles(dt);
    updateMessage(dt);

    if (Math.random() < dt * 16) {
      const colors = [palette.gold, palette.berry, palette.teal, palette.paper];
      const x = game.camera + 100 + Math.random() * 760;
      const particle = makeParticle(x, -15, colors[Math.floor(Math.random() * colors.length)], 8);
      particle.vx = (Math.random() - 0.5) * 90;
      particle.vy = 90 + Math.random() * 90;
      particle.gravity = 55;
      particle.life = 2.4;
      particle.maxLife = 2.4;
      game.particles.push(particle);
    }

    if (game.victoryTimer <= 0) {
      game.mode = "won";
      showResult(true);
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

    if (player.grounded) {
      player.coyote = 0.11;
    } else {
      player.coyote = Math.max(0, player.coyote - dt);
    }

    if (player.jumpBuffer > 0 && player.coyote > 0) {
      player.vy = -JUMP_SPEED;
      player.grounded = false;
      player.coyote = 0;
      player.jumpBuffer = 0;
      playSound("jump");
      burst(player.x + player.w / 2, player.y + player.h, "#e8d8a7", 5, 80);
    }

    const acceleration = player.grounded ? 1850 : 1120;
    const targetVelocity = direction * MOVE_SPEED * (player.attackTimer > 0 ? 0.72 : 1);
    player.vx = moveToward(player.vx, targetVelocity, acceleration * dt);

    if (direction !== 0) {
      player.facing = direction;
      player.walkPhase += Math.abs(player.vx) * dt * 0.045;
    }

    player.previousBottom = player.y + player.h;
    const previousX = player.x;
    player.x += player.vx * dt;
    player.vy += GRAVITY * dt;
    player.y += player.vy * dt;
    resolveRaisedPlatformSides(player, previousX);
    player.grounded = false;

    let landingY = Infinity;
    for (const platform of platforms) {
      const overlapsX = player.x + player.w > platform.x + 5 && player.x < platform.x + platform.w - 5;
      const crossedTop = player.previousBottom <= platform.y + 4 && player.y + player.h >= platform.y;
      if (overlapsX && crossedTop && player.vy >= 0 && platform.y < landingY) {
        landingY = platform.y;
      }
    }

    if (landingY !== Infinity) {
      player.y = landingY - player.h;
      player.vy = 0;
      player.grounded = true;
    }

    const minX = game.boss.active ? ARENA_START + 18 : 0;
    player.x = clamp(player.x, minX, WORLD_WIDTH - player.w - 12);

    updateCheckpoint();

    if (player.y > HEIGHT + 120) {
      loseHealthToFall();
      return;
    }

    if (player.attackTimer > 0.08) {
      resolveBarbellHits();
    }
  }

  function resolveRaisedPlatformSides(player, previousX) {
    const previousRight = previousX + player.w;
    const currentRight = player.x + player.w;

    for (const platform of platforms) {
      if (!platform.ledge) continue;

      const playerIsBelowTop = player.y + player.h > platform.y + 8;
      if (!playerIsBelowTop) continue;

      if (player.vx > 0 && previousRight <= platform.x + 6 && currentRight > platform.x) {
        player.x = platform.x - player.w;
        player.vx = 0;
      } else if (
        player.vx < 0 &&
        previousX >= platform.x + platform.w - 6 &&
        player.x < platform.x + platform.w
      ) {
        player.x = platform.x + platform.w;
        player.vx = 0;
      }
    }
  }

  function updateCheckpoint() {
    for (let index = game.checkpointIndex + 1; index < checkpoints.length; index += 1) {
      if (game.player.x >= checkpoints[index].threshold) {
        game.checkpointIndex = index;
      }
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

    const checkpoint = checkpoints[game.checkpointIndex];
    Object.assign(game.player, {
      x: checkpoint.x,
      y: checkpoint.y,
      vx: 0,
      vy: 0,
      grounded: true,
      invulnerable: 1.4,
    });
    showMessage("Сапоги промокли, но Кот уже вернулся на последнюю крышу!", 2.1);
    updateHud();
  }

  function hurtPlayer(sourceX, text = "Ай! Кот потерял одну силу.") {
    const player = game.player;
    if (player.invulnerable > 0 || game.mode !== "playing") return false;

    game.health -= 1;
    player.invulnerable = 1.5;
    player.vy = -470;
    player.vx = player.x + player.w / 2 < sourceX ? -250 : 250;
    burst(player.x + player.w / 2, player.y + 20, palette.berry, 9, 170);
    playSound("hurt");
    showMessage(text, 1.7);
    updateHud();

    if (game.health <= 0) {
      endGame();
    }

    return true;
  }

  function updateCoins() {
    const player = game.player;
    for (const coin of game.coins) {
      if (coin.collected) continue;
      const dx = player.x + player.w / 2 - coin.x;
      const dy = player.y + player.h / 2 - coin.y;
      if (dx * dx + dy * dy < 34 * 34) {
        coin.collected = true;
        game.collectedCoins += 1;
        burst(coin.x, coin.y, palette.gold, 10, 150);
        playSound("coin");
        if (game.collectedCoins === TOTAL_COINS) {
          showMessage("Все монеты собраны! Вот это кошачья ловкость!", 2.4);
        }
      }
    }
  }

  function updateEnemies(dt) {
    const player = game.player;

    for (const enemy of game.enemies) {
      if (!enemy.alive) continue;

      if (enemy.readyDelay > 0) {
        enemy.readyDelay = Math.max(0, enemy.readyDelay - dt);
        continue;
      }

      const distanceToPlayer = Math.abs(player.x - enemy.x);
      if (distanceToPlayer < 230 && enemy.summoned) {
        enemy.dir = player.x < enemy.x ? -1 : 1;
      }

      enemy.x += enemy.dir * enemy.speed * dt;
      if (enemy.x <= enemy.min) {
        enemy.x = enemy.min;
        enemy.dir = 1;
      } else if (enemy.x + enemy.w >= enemy.max) {
        enemy.x = enemy.max - enemy.w;
        enemy.dir = -1;
      }

      enemy.y = enemy.ground - enemy.h + Math.sin(game.time * 6 + enemy.phase) * 1.5;

      if (!rectsOverlap(player, enemy)) continue;

      const landedOnTop =
        player.vy > 130 &&
        player.previousBottom <= enemy.y + 12 &&
        player.y + player.h >= enemy.y;

      if (landedOnTop) {
        defeatEnemy(enemy, true);
        player.y = enemy.y - player.h;
        player.vy = -510;
      } else {
        const wasHurt = hurtPlayer(enemy.x + enemy.w / 2, "Заводная крыса толкнула Кота!");
        if (wasHurt && enemy.summoned) {
          const pushDirection = enemy.x < player.x ? -1 : 1;
          enemy.x = clamp(enemy.x + pushDirection * 72, enemy.min, enemy.max - enemy.w);
          enemy.dir = pushDirection;
        }
      }
    }
  }

  function resolveBarbellHits() {
    const player = game.player;
    const attackBox = {
      x: player.facing > 0 ? player.x + player.w - 4 : player.x - 78,
      y: player.y + 10,
      w: 82,
      h: 46,
    };

    for (const enemy of game.enemies) {
      if (!enemy.alive || enemy.readyDelay > 0 || enemy.lastHitSerial === attackSerial) continue;
      if (rectsOverlap(attackBox, enemy)) {
        enemy.lastHitSerial = attackSerial;
        defeatEnemy(enemy, false);
      }
    }

    const boss = game.boss;
    if (!boss.active || boss.state === "defeated" || boss.lastBarSerial === attackSerial) return;
    if (rectsOverlap(attackBox, boss)) {
      boss.lastBarSerial = attackSerial;
      burst(attackBox.x + attackBox.w / 2, attackBox.y + 14, "#e5edf0", 5, 100);
      playSound("clang");
      if (boss.shield) {
        showMessage(`Щит держится! Осталось защитников: ${countLivingGuards()}.`, 1.5);
      } else {
        showMessage("Штанга Волка только сердит. Нужен фирменный прыжок сверху!", 1.8);
      }
    }
  }

  function defeatEnemy(enemy, stomped) {
    if (!enemy.alive) return;
    enemy.alive = false;
    burst(enemy.x + enemy.w / 2, enemy.y + enemy.h / 2, enemy.summoned ? palette.shield : palette.gold, 12, 190);
    playSound(stomped ? "stomp" : "hit");

    if (!game.tips.firstEnemy && !enemy.summoned) {
      game.tips.firstEnemy = true;
      showMessage(stomped ? "Ловко! Крыс можно сбивать и штангой — клавиша F." : "Точно! Штанга отлично справляется с мелкими врагами.", 2.2);
    }

    if (enemy.summoned) {
      const remaining = countLivingGuards();
      if (remaining > 0) {
        showMessage(`Защитник побеждён. Осталось: ${remaining}.`, 1.35);
      }
    }
  }

  function countLivingGuards() {
    return game.enemies.filter((enemy) => enemy.summoned && enemy.alive).length;
  }

  function beginBossFight() {
    const boss = game.boss;
    game.health = MAX_HEALTH;
    boss.active = true;
    boss.state = "intro";
    boss.timer = 1.15;
    game.checkpointIndex = checkpoints.length - 1;
    game.player.x = Math.max(game.player.x, ARENA_START + 18);
    ui.bossHud.hidden = false;
    showMessage("У ворот Кот перевёл дух. Силы восстановлены — следите за красными глазами Волка!", 3.2);
    playSound("boss");
  }

  function beginSummonWarning() {
    const boss = game.boss;
    boss.state = "summonWarn";
    boss.timer = 1.8;
    boss.shield = true;
    showMessage("Глаза вспыхнули! Волк поднял руку и зовёт ровно пять защитников.", 2.2);
  }

  function spawnBossGuards() {
    const boss = game.boss;
    if (boss.guardsSpawned) return;

    GUARD_SPAWN_SLOTS.forEach((slot, index) => {
      const safeX = Math.abs(slot - game.player.x) < 135 ? slot + 150 : slot;
      const blueprint = {
        x: clamp(safeX, ARENA_START + 145, boss.x - 48),
        ground: BOSS_GROUND,
        min: clamp(safeX - 34, ARENA_START + 70, boss.x - 100),
        max: clamp(safeX + 78, ARENA_START + 160, boss.x - 8),
        dir: index % 2 ? -1 : 1,
      };
      game.enemies.push(createEnemy(blueprint, index, true));
      burst(blueprint.x + 20, BOSS_GROUND - 18, palette.shield, 7, 120);
    });

    boss.guardsSpawned = true;
    boss.state = "shielded";
    boss.timer = 0;
    playSound("summon");
    showMessage("Пять защитников! Пока хотя бы один на ногах, Волка окружает щит.", 3);
  }

  function openBossVulnerability(message) {
    const boss = game.boss;
    boss.shield = false;
    boss.state = "recovery";
    boss.timer = 3.1;
    burst(boss.x + boss.w / 2, boss.y + boss.h / 2, palette.shield, 20, 230);
    playSound("shieldBreak");
    showMessage(message, 2.4);
  }

  function beginSlamWarning() {
    const boss = game.boss;
    boss.state = "windup";
    boss.timer = Math.max(0.95, 1.35 - (MAX_BOSS_HEALTH - boss.health) * 0.08);
    boss.targetX = clamp(
      game.player.x + game.player.w / 2 + game.player.vx * 0.22,
      ARENA_START + 95,
      WORLD_WIDTH - 100,
    );
    boss.slamDamageDone = false;
    showMessage("Глаза Волка светятся — уходите с красной метки!", 1.45);
    playSound("warning");
  }

  function performSlam() {
    const boss = game.boss;
    boss.state = "slam";
    boss.timer = 0.34;
    boss.slamDamageDone = false;
    game.shake = 0.34;
    playSound("slam");
  }

  function updateBoss(dt) {
    const boss = game.boss;
    const player = game.player;

    if (!boss.active && player.x > ARENA_START + 20) {
      beginBossFight();
    }

    if (!boss.active) return;

    boss.pulse += dt;
    boss.timer = Math.max(0, boss.timer - dt);

    if (boss.state === "intro" && boss.timer <= 0) {
      beginSummonWarning();
    } else if (boss.state === "summonWarn" && boss.timer <= 0) {
      spawnBossGuards();
    } else if (boss.state === "shielded" && boss.guardsSpawned && countLivingGuards() === 0) {
      openBossVulnerability("Щит рассыпался! Сейчас — прыгайте Волку на голову!");
      game.tips.bossShield = true;
    } else if (boss.state === "hurt" && boss.timer <= 0) {
      boss.state = "idle";
      boss.timer = 0.75;
    } else if (boss.state === "idle" && boss.timer <= 0) {
      beginSlamWarning();
    } else if (boss.state === "windup" && boss.timer <= 0) {
      performSlam();
    } else if (boss.state === "slam") {
      if (!boss.slamDamageDone) {
        boss.slamDamageDone = true;
        const playerCenter = player.x + player.w / 2;
        const closeToImpact = Math.abs(playerCenter - boss.targetX) < 92;
        const lowEnough = player.y + player.h > BOSS_GROUND - 112;
        if (closeToImpact && lowEnough) {
          hurtPlayer(boss.targetX, "Бум! Тяжёлые лапы попали по отмеченному месту.");
        }
        burst(boss.targetX, BOSS_GROUND - 8, palette.roofLight, 18, 240);
      }
      if (boss.timer <= 0) {
        boss.state = "recovery";
        boss.timer = Math.max(2.15, 2.75 - (MAX_BOSS_HEALTH - boss.health) * 0.12);
        showMessage("Волк запыхался! Прыгайте сверху, пока над ним кружатся звёзды.", 2);
      }
    } else if (boss.state === "recovery" && boss.timer <= 0) {
      boss.state = "idle";
      boss.timer = 0.55;
    }

    resolveBossCollision();
  }

  function resolveBossCollision() {
    const boss = game.boss;
    const player = game.player;

    if (boss.state === "defeated" || !rectsOverlap(player, boss)) return;

    const crossedHead =
      player.vy > 120 &&
      player.previousBottom <= boss.y + 26 &&
      player.y + player.h >= boss.y;

    if (crossedHead) {
      player.y = boss.y - player.h;
      player.vy = -610;

      if (boss.shield) {
        burst(player.x + player.w / 2, player.y + player.h, palette.shield, 11, 175);
        playSound("clang");
        showMessage(`Щит оттолкнул Кота! Сначала победите защитников: ${countLivingGuards()}.`, 1.9);
        return;
      }

      if (boss.state === "recovery") {
        damageBoss();
        return;
      }

      hurtPlayer(boss.x + boss.w / 2, "Волк ещё не устал. Дождитесь звёзд после тяжёлого удара!");
      return;
    }

    if (boss.state === "recovery" && !boss.shield) {
      return;
    }

    if (boss.shield) {
      const pushedLeft = player.x + player.w / 2 < boss.x + boss.w / 2;
      player.x = pushedLeft ? boss.x - player.w - 4 : boss.x + boss.w + 4;
      player.vx = pushedLeft ? -180 : 180;
      if (!game.tips.bossShield) {
        game.tips.bossShield = true;
        showMessage(`Бирюзовый щит не пропустит Кота. Защитников: ${countLivingGuards()}.`, 2);
      }
      return;
    }

    hurtPlayer(boss.x + boss.w / 2, "Огромная лапа оттолкнула Кота!");
  }

  function damageBoss() {
    const boss = game.boss;
    boss.health -= 1;
    game.health = Math.min(MAX_HEALTH, game.health + 1);
    boss.state = "hurt";
    boss.timer = 0.72;
    game.shake = 0.22;
    burst(boss.x + boss.w / 2, boss.y + 4, palette.gold, 20, 260);
    playSound("bossHit");

    if (boss.health <= 0) {
      completeLevel();
    } else {
      const hitsLeft = boss.health;
      showMessage(`Фирменный удар! +1 сила. Осталось точных прыжков: ${hitsLeft}.`, 2);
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

  function makeParticle(x, y, color, size = 5) {
    return {
      x,
      y,
      vx: 0,
      vy: 0,
      gravity: 420,
      life: 0.75,
      maxLife: 0.75,
      color,
      size,
      rotation: Math.random() * Math.PI,
      spin: (Math.random() - 0.5) * 8,
    };
  }

  function burst(x, y, color, amount = 8, force = 140) {
    for (let index = 0; index < amount; index += 1) {
      const angle = (Math.PI * 2 * index) / amount + Math.random() * 0.5;
      const speed = force * (0.45 + Math.random() * 0.65);
      const particle = makeParticle(x, y, color, 3 + Math.random() * 5);
      particle.vx = Math.cos(angle) * speed;
      particle.vy = Math.sin(angle) * speed - 70;
      game.particles.push(particle);
    }
  }

  function updateCamera(dt) {
    let target = clamp(game.player.x - WIDTH * 0.31, 0, WORLD_WIDTH - WIDTH);
    if (game.boss.active) {
      target = WORLD_WIDTH - WIDTH;
    }
    game.camera += (target - game.camera) * Math.min(1, dt * 5.2);
  }

  function updateMessage(dt) {
    if (game.messageTimer <= 0) return;
    game.messageTimer = Math.max(0, game.messageTimer - dt);
    if (game.messageTimer === 0) {
      ui.message.classList.remove("is-visible");
    }
  }

  function showMessage(text, duration = 2) {
    ui.message.textContent = text;
    ui.message.classList.add("is-visible");
    game.messageTimer = duration;
  }

  function bossStateLabel() {
    const boss = game.boss;
    const labels = {
      intro: "выходит на арену",
      summonWarn: "поднимает руку · зовёт 5",
      shielded: `щит · защитников ${countLivingGuards()}`,
      idle: "наблюдает за Котом",
      windup: "глаза светятся · уклоняйтесь",
      slam: "тяжёлый удар",
      recovery: "уязвим · прыгайте сверху",
      hurt: "получил фирменный удар",
      defeated: "побеждён",
    };
    return labels[boss.state] || "готовится к атаке";
  }

  function updateHud() {
    const filled = "♥".repeat(Math.max(0, game.health));
    const empty = "♡".repeat(Math.max(0, MAX_HEALTH - game.health));
    ui.health.textContent = filled + empty;
    ui.health.setAttribute("aria-label", `${game.health} из ${MAX_HEALTH} единиц здоровья`);
    ui.coins.textContent = `${game.collectedCoins} / ${TOTAL_COINS}`;
    ui.bossHud.hidden = !game.boss.active;
    ui.bossState.textContent = bossStateLabel();
    ui.bossBar.style.transform = `scaleX(${Math.max(0, game.boss.health) / MAX_BOSS_HEALTH})`;
    ui.bossTrack.setAttribute("aria-valuenow", String(Math.max(0, game.boss.health)));
  }

  function draw() {
    ctx.save();
    if (game.shake > 0) {
      const strength = game.shake * 14;
      ctx.translate((Math.random() - 0.5) * strength, (Math.random() - 0.5) * strength);
    }

    drawBackground();
    ctx.save();
    ctx.translate(-game.camera, 0);
    drawPlatforms();
    drawRooftopDetails();
    drawBossTelegraphs();
    drawCoins();
    drawEnemies();
    if (game.boss.active) drawBoss();
    drawPlayer();
    drawParticles();
    ctx.restore();
    drawFrameAccents();
    ctx.restore();
  }

  function drawBackground() {
    const gradient = ctx.createLinearGradient(0, 0, 0, HEIGHT);
    gradient.addColorStop(0, "#79d5e7");
    gradient.addColorStop(0.62, "#e3f2d5");
    gradient.addColorStop(1, "#ffe0a0");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    ctx.save();
    ctx.fillStyle = "#fff1b8";
    ctx.shadowColor = "rgba(255, 228, 132, 0.65)";
    ctx.shadowBlur = 38;
    ctx.beginPath();
    ctx.arc(790, 105, 48, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    const cloudShift = (game.camera * 0.08 + game.visualTime * 4) % 310;
    for (let index = -1; index < 5; index += 1) {
      drawCloud(index * 310 - cloudShift, 76 + (index % 3) * 43, 0.75 + (index % 2) * 0.18);
    }

    drawFarCity();
    drawNearCity();
  }

  function drawCloud(x, y, scale) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    ctx.fillStyle = "rgba(255, 255, 244, 0.72)";
    ctx.beginPath();
    ctx.arc(32, 20, 19, 0, Math.PI * 2);
    ctx.arc(58, 12, 27, 0, Math.PI * 2);
    ctx.arc(88, 24, 21, 0, Math.PI * 2);
    ctx.rect(31, 20, 58, 25);
    ctx.fill();
    ctx.restore();
  }

  function drawFarCity() {
    const shift = (game.camera * 0.14) % 150;
    ctx.save();
    ctx.translate(-shift, 0);
    for (let index = -1; index < 9; index += 1) {
      const x = index * 150;
      const height = 86 + ((index * 37 + 120) % 82);
      const y = 370 - height;
      ctx.fillStyle = index % 2 ? "#9cbfc0" : "#88b1b6";
      ctx.fillRect(x, y, 118, height + 180);
      ctx.fillStyle = "#7599a2";
      ctx.beginPath();
      ctx.moveTo(x - 7, y);
      ctx.lineTo(x + 59, y - 45 - (index % 3) * 10);
      ctx.lineTo(x + 125, y);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "rgba(255, 239, 161, 0.7)";
      for (let row = 0; row < 3; row += 1) {
        for (let col = 0; col < 3; col += 1) {
          ctx.fillRect(x + 18 + col * 30, y + 22 + row * 28, 10, 13);
        }
      }
    }
    ctx.restore();
  }

  function drawNearCity() {
    const shift = (game.camera * 0.28) % 240;
    ctx.save();
    ctx.translate(-shift, 0);
    for (let index = -1; index < 6; index += 1) {
      const x = index * 240;
      const y = 350 + (index % 2) * 22;
      ctx.fillStyle = index % 2 ? "#d79a72" : "#c88970";
      ctx.fillRect(x, y, 190, HEIGHT - y);
      ctx.fillStyle = "#a55548";
      ctx.beginPath();
      ctx.moveTo(x - 10, y);
      ctx.lineTo(x + 95, y - 48);
      ctx.lineTo(x + 200, y);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  function drawPlatforms() {
    for (const platform of platforms) {
      const shades = ["#a8463b", "#9d5861", "#b45d3e"];
      const roofShades = [palette.roofLight, "#d76b72", "#e48750"];
      const buildingColor = shades[platform.tone % shades.length];
      const roofColor = roofShades[platform.tone % roofShades.length];

      ctx.fillStyle = buildingColor;
      ctx.fillRect(platform.x, platform.y + 14, platform.w, HEIGHT - platform.y + 110);

      ctx.fillStyle = roofColor;
      ctx.beginPath();
      ctx.moveTo(platform.x - 8, platform.y + 18);
      ctx.lineTo(platform.x + 12, platform.y);
      ctx.lineTo(platform.x + platform.w - 12, platform.y);
      ctx.lineTo(platform.x + platform.w + 8, platform.y + 18);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = palette.deepInk;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(platform.x - 5, platform.y + 16);
      ctx.lineTo(platform.x + 12, platform.y);
      ctx.lineTo(platform.x + platform.w - 12, platform.y);
      ctx.lineTo(platform.x + platform.w + 5, platform.y + 16);
      ctx.stroke();

      ctx.strokeStyle = "rgba(94, 45, 43, 0.42)";
      ctx.lineWidth = 2;
      for (let tileX = platform.x + 26; tileX < platform.x + platform.w - 15; tileX += 45) {
        ctx.beginPath();
        ctx.moveTo(tileX, platform.y + 2);
        ctx.lineTo(tileX + 12, platform.y + 16);
        ctx.stroke();
      }

      if (platform.ledge) {
        drawRaisedPlatformEdge(platform);
      } else {
        drawBuildingWindows(platform);
      }
    }
  }

  function drawRaisedPlatformEdge(platform) {
    ctx.save();
    ctx.strokeStyle = palette.paper;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(platform.x + 14, platform.y);
    ctx.lineTo(platform.x + platform.w - 14, platform.y);
    ctx.stroke();

    ctx.fillStyle = "#673f4b";
    roundedRectPath(ctx, platform.x + platform.w / 2 - 14, platform.y + 38, 28, 38, 5);
    ctx.fill();
    ctx.fillStyle = "#ffe58d";
    ctx.fillRect(platform.x + platform.w / 2 - 9, platform.y + 44, 18, 23);
    ctx.restore();
  }

  function drawBuildingWindows(platform) {
    const baseY = platform.y + 38;
    for (let x = platform.x + 35; x < platform.x + platform.w - 25; x += 88) {
      ctx.fillStyle = "#673f4b";
      roundedRectPath(ctx, x, baseY, 28, 40, 4);
      ctx.fill();
      ctx.fillStyle = (Math.floor(x / 88) + platform.tone) % 2 ? "#ffe58d" : "#8ab8b0";
      ctx.fillRect(x + 5, baseY + 6, 18, 25);
      ctx.strokeStyle = "#673f4b";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x + 14, baseY + 6);
      ctx.lineTo(x + 14, baseY + 31);
      ctx.moveTo(x + 5, baseY + 18);
      ctx.lineTo(x + 23, baseY + 18);
      ctx.stroke();
    }
  }

  function drawRooftopDetails() {
    for (const chimney of chimneyBlueprints) {
      drawChimney(chimney.x, chimney.ground, chimney.height);
    }

    drawArrowSign(260, 430, "МОНЕТЫ →");
    drawArrowSign(3155, 450, "СТАРЫЕ ВОРОТА →");

    ctx.save();
    ctx.strokeStyle = "#345468";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(1420, 330);
    ctx.quadraticCurveTo(1570, 365, 1720, 326);
    ctx.stroke();
    const clothColors = [palette.gold, palette.teal, palette.berry];
    for (let index = 0; index < 5; index += 1) {
      const x = 1460 + index * 57;
      const y = 340 + Math.sin(index * 1.2) * 7;
      ctx.fillStyle = clothColors[index % clothColors.length];
      ctx.fillRect(x, y, 25, 23 + (index % 2) * 8);
    }
    ctx.restore();

    if (game.boss.active) {
      ctx.fillStyle = "#203c4f";
      ctx.fillRect(ARENA_START - 15, 292, 28, 158);
      ctx.fillStyle = "#d9b556";
      for (let y = 300; y < 438; y += 26) ctx.fillRect(ARENA_START - 10, y, 18, 8);
    }
  }

  function drawChimney(x, ground, height) {
    ctx.fillStyle = "#774653";
    ctx.strokeStyle = palette.deepInk;
    ctx.lineWidth = 3;
    ctx.fillRect(x, ground - height, 40, height);
    ctx.strokeRect(x, ground - height, 40, height);
    ctx.fillStyle = "#9d5d58";
    ctx.fillRect(x - 5, ground - height - 8, 50, 13);
    ctx.strokeRect(x - 5, ground - height - 8, 50, 13);
  }

  function drawArrowSign(x, ground, label) {
    ctx.save();
    ctx.translate(x, ground - 74);
    ctx.fillStyle = "#66404c";
    ctx.fillRect(8, 25, 8, 54);
    ctx.fillStyle = palette.paper;
    ctx.strokeStyle = palette.deepInk;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(112, 0);
    ctx.lineTo(126, 16);
    ctx.lineTo(112, 32);
    ctx.lineTo(0, 32);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = palette.deepInk;
    ctx.font = "900 12px Trebuchet MS";
    ctx.textAlign = "center";
    ctx.fillText(label, 61, 21);
    ctx.restore();
  }

  function drawCoins() {
    for (const coin of game.coins) {
      if (coin.collected) continue;
      const bob = Math.sin(game.visualTime * 4 + coin.index) * 5;
      const squash = 0.28 + Math.abs(Math.cos(game.visualTime * 3.2 + coin.index)) * 0.72;
      ctx.save();
      ctx.translate(coin.x, coin.y + bob);
      ctx.scale(squash, 1);
      ctx.fillStyle = palette.gold;
      ctx.strokeStyle = palette.goldDark;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, 0, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#fff2a8";
      ctx.fillRect(-3, -8, 5, 10);
      ctx.restore();
    }
  }

  function drawEnemies() {
    for (const enemy of game.enemies) {
      if (!enemy.alive) continue;
      drawEnemy(enemy);
    }
  }

  function drawEnemy(enemy) {
    ctx.save();
    const spawnAlpha = enemy.readyDelay > 0 ? 0.42 + Math.sin(game.visualTime * 18) * 0.2 : 1;
    ctx.globalAlpha = spawnAlpha;
    ctx.translate(enemy.x + enemy.w / 2, enemy.y + enemy.h);
    ctx.scale(enemy.dir, 1);
    const hop = Math.sin(game.visualTime * 7 + enemy.phase) * 1.4;
    ctx.translate(0, hop);

    if (enemy.summoned) {
      ctx.strokeStyle = "rgba(100, 216, 208, 0.82)";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, -18, 28, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.strokeStyle = palette.deepInk;
    ctx.lineWidth = 3;
    ctx.fillStyle = enemy.summoned ? "#6db7ad" : "#8b6b72";
    ctx.beginPath();
    ctx.ellipse(0, -17, 20, 15, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#bfc9c5";
    ctx.beginPath();
    ctx.arc(14, -23, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#d6a4a0";
    ctx.beginPath();
    ctx.moveTo(8, -32);
    ctx.lineTo(10, -43);
    ctx.lineTo(18, -33);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = palette.deepInk;
    ctx.beginPath();
    ctx.arc(18, -25, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = palette.berry;
    ctx.beginPath();
    ctx.arc(26, -20, 3, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = palette.deepInk;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-20, -18);
    ctx.quadraticCurveTo(-35, -30, -31, -7);
    ctx.stroke();
    ctx.fillStyle = palette.gold;
    ctx.beginPath();
    ctx.arc(-32, -9, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = palette.deepInk;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-8, -5);
    ctx.lineTo(-11, 1);
    ctx.moveTo(11, -5);
    ctx.lineTo(14, 1);
    ctx.stroke();

    if (enemy.summoned) {
      ctx.fillStyle = palette.shield;
      ctx.strokeStyle = palette.deepInk;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-8, -21);
      ctx.lineTo(4, -25);
      ctx.lineTo(7, -12);
      ctx.lineTo(-1, -7);
      ctx.lineTo(-8, -12);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    ctx.restore();
  }

  function drawBossTelegraphs() {
    const boss = game.boss;
    if (!boss.active) return;

    if (boss.state === "summonWarn") {
      const progress = 1 - boss.timer / 1.8;
      GUARD_SPAWN_SLOTS.forEach((x, index) => {
        ctx.save();
        ctx.translate(x + 20, BOSS_GROUND - 4);
        ctx.strokeStyle = `rgba(100, 216, 208, ${0.55 + progress * 0.4})`;
        ctx.fillStyle = "rgba(100, 216, 208, 0.18)";
        ctx.lineWidth = 4;
        ctx.setLineDash([8, 7]);
        ctx.beginPath();
        ctx.ellipse(0, 0, 27 + progress * 8, 10 + progress * 4, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = palette.deepInk;
        ctx.font = "900 12px Trebuchet MS";
        ctx.textAlign = "center";
        ctx.fillText(String(index + 1), 0, -14);
        ctx.restore();
      });
    }

    if (boss.state === "windup" || boss.state === "slam") {
      const pulse = 0.72 + Math.sin(game.visualTime * 15) * 0.18;
      ctx.save();
      ctx.translate(boss.targetX, BOSS_GROUND - 3);
      ctx.fillStyle = boss.state === "slam" ? "rgba(201, 61, 99, 0.66)" : `rgba(201, 61, 99, ${0.3 + pulse * 0.18})`;
      ctx.strokeStyle = palette.paper;
      ctx.lineWidth = 4;
      ctx.setLineDash([12, 9]);
      ctx.beginPath();
      ctx.ellipse(0, 0, 94, 24, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.strokeStyle = palette.berry;
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(-16, -13);
      ctx.lineTo(16, 13);
      ctx.moveTo(16, -13);
      ctx.lineTo(-16, 13);
      ctx.stroke();
      ctx.restore();
    }
  }

  function drawBoss() {
    const boss = game.boss;
    const defeated = boss.state === "defeated";
    ctx.save();
    ctx.translate(boss.x + boss.w / 2, boss.y + boss.h);
    if (defeated) {
      ctx.translate(4, 3);
      ctx.rotate(0.12);
    }

    const leftHand = bossHandPosition("left");
    const rightHand = bossHandPosition("right");
    drawBossArm(-28, -84, leftHand.x, leftHand.y, leftHand.r);
    drawBossArm(28, -84, rightHand.x, rightHand.y, rightHand.r);

    ctx.strokeStyle = palette.deepInk;
    ctx.lineWidth = 5;
    ctx.fillStyle = "#574c72";
    ctx.beginPath();
    ctx.moveTo(-36, -52);
    ctx.lineTo(-46, -2);
    ctx.lineTo(-8, -2);
    ctx.lineTo(0, -48);
    ctx.lineTo(10, -2);
    ctx.lineTo(47, -2);
    ctx.lineTo(36, -54);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = palette.wolf;
    ctx.beginPath();
    ctx.ellipse(0, -78, 48, 61, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = palette.wolfLight;
    ctx.beginPath();
    ctx.ellipse(0, -75, 26, 34, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = palette.wolf;
    ctx.beginPath();
    ctx.moveTo(-43, -120);
    ctx.lineTo(-35, -154);
    ctx.lineTo(-10, -128);
    ctx.closePath();
    ctx.moveTo(43, -120);
    ctx.lineTo(35, -154);
    ctx.lineTo(10, -128);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = palette.wolf;
    ctx.beginPath();
    ctx.ellipse(0, -116, 48, 39, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#d8c3ae";
    ctx.beginPath();
    ctx.ellipse(0, -102, 31, 19, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    const eyesGlowing = ["summonWarn", "windup", "slam"].includes(boss.state);
    ctx.save();
    if (eyesGlowing) {
      ctx.shadowColor = "#ff294f";
      ctx.shadowBlur = 24 + Math.sin(game.visualTime * 17) * 7;
    }
    ctx.fillStyle = eyesGlowing ? "#ff3154" : "#d72a45";
    ctx.beginPath();
    ctx.ellipse(-18, -122, eyesGlowing ? 9 : 7, eyesGlowing ? 7 : 6, 0, 0, Math.PI * 2);
    ctx.ellipse(18, -122, eyesGlowing ? 9 : 7, eyesGlowing ? 7 : 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = "#090b0d";
    ctx.beginPath();
    ctx.arc(-17 + Math.sin(game.visualTime * 2) * 1.5, -121, 2.8, 0, Math.PI * 2);
    ctx.arc(17 + Math.sin(game.visualTime * 2) * 1.5, -121, 2.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.fillStyle = palette.deepInk;
    ctx.beginPath();
    ctx.moveTo(-8, -108);
    ctx.lineTo(8, -108);
    ctx.lineTo(0, -99);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = palette.deepInk;
    ctx.lineWidth = 3;
    ctx.beginPath();
    if (defeated) {
      ctx.moveTo(-16, -90);
      ctx.quadraticCurveTo(0, -81, 16, -90);
    } else if (boss.state === "recovery") {
      ctx.moveTo(-15, -87);
      ctx.quadraticCurveTo(0, -96, 15, -87);
    } else {
      ctx.moveTo(-17, -91);
      ctx.quadraticCurveTo(0, -81, 17, -91);
    }
    ctx.stroke();

    if (boss.shield) {
      ctx.save();
      ctx.strokeStyle = "rgba(100, 216, 208, 0.95)";
      ctx.fillStyle = "rgba(100, 216, 208, 0.13)";
      ctx.lineWidth = 6;
      ctx.setLineDash([18, 9]);
      ctx.rotate(game.visualTime * 0.3);
      ctx.beginPath();
      ctx.ellipse(0, -77, 92, 105, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();

      const guards = Math.max(1, countLivingGuards());
      for (let index = 0; index < guards; index += 1) {
        const angle = game.visualTime * 0.7 + (Math.PI * 2 * index) / guards;
        ctx.fillStyle = palette.shield;
        ctx.strokeStyle = palette.deepInk;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(Math.cos(angle) * 78, -77 + Math.sin(angle) * 91, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    }

    if (boss.state === "recovery") {
      for (let index = 0; index < 3; index += 1) {
        const angle = game.visualTime * 2.8 + (Math.PI * 2 * index) / 3;
        drawStar(Math.cos(angle) * 45, -168 + Math.sin(angle) * 10, 8, palette.gold);
      }
    }

    if (boss.state === "summonWarn") {
      ctx.fillStyle = palette.paper;
      ctx.strokeStyle = palette.deepInk;
      ctx.lineWidth = 3;
      roundedRectPath(ctx, 38, -212, 58, 31, 8);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = palette.berry;
      ctx.font = "900 17px Trebuchet MS";
      ctx.textAlign = "center";
      ctx.fillText("× 5", 67, -191);
    }

    ctx.restore();
  }

  function bossHandPosition(side) {
    const state = game.boss.state;
    if (state === "summonWarn") {
      return side === "right" ? { x: 65, y: -205, r: 25 } : { x: -77, y: -58, r: 28 };
    }
    if (state === "windup") {
      return side === "right" ? { x: 78, y: -170, r: 30 } : { x: -78, y: -170, r: 30 };
    }
    if (state === "slam") {
      return side === "right" ? { x: 82, y: -12, r: 34 } : { x: -82, y: -12, r: 34 };
    }
    if (state === "recovery" || state === "defeated") {
      return side === "right" ? { x: 90, y: -5, r: 32 } : { x: -90, y: -5, r: 32 };
    }
    return side === "right" ? { x: 86, y: -56, r: 31 } : { x: -86, y: -56, r: 31 };
  }

  function drawBossArm(fromX, fromY, toX, toY, radius) {
    ctx.lineCap = "round";
    ctx.strokeStyle = palette.deepInk;
    ctx.lineWidth = 34;
    ctx.beginPath();
    ctx.moveTo(fromX, fromY);
    ctx.lineTo(toX, toY);
    ctx.stroke();
    ctx.strokeStyle = palette.wolf;
    ctx.lineWidth = 25;
    ctx.stroke();
    ctx.fillStyle = palette.wolfLight;
    ctx.strokeStyle = palette.deepInk;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(toX, toY, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.lineCap = "butt";
  }

  function drawPlayer() {
    const player = game.player;
    if (player.invulnerable > 0 && Math.floor(player.invulnerable * 14) % 2 === 0) return;

    ctx.save();
    ctx.translate(player.x + player.w / 2, player.y + player.h);
    ctx.scale(player.facing, 1);

    const run = player.grounded ? Math.sin(player.walkPhase) * Math.min(1, Math.abs(player.vx) / 180) : 0;
    const squash = player.grounded ? 0 : clamp(player.vy / 1400, -0.08, 0.1);
    ctx.scale(1 - squash, 1 + squash);

    ctx.fillStyle = palette.teal;
    ctx.strokeStyle = palette.deepInk;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-11, -45);
    ctx.lineTo(-31 - Math.abs(run) * 3, -30);
    ctx.lineTo(-19, -12);
    ctx.lineTo(7, -29);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = palette.boot;
    ctx.beginPath();
    ctx.moveTo(-14, -20);
    ctx.lineTo(-18 - run * 3, -2);
    ctx.lineTo(-4 - run * 2, -2);
    ctx.lineTo(-1, -19);
    ctx.closePath();
    ctx.moveTo(4, -20);
    ctx.lineTo(5 + run * 3, -2);
    ctx.lineTo(20 + run * 2, -2);
    ctx.lineTo(14, -20);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = palette.orange;
    ctx.beginPath();
    ctx.ellipse(0, -31, 17, 23, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = palette.deepInk;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-14, -29);
    ctx.quadraticCurveTo(-28, -20, -27, -5);
    ctx.stroke();

    ctx.fillStyle = palette.orangeLight;
    ctx.beginPath();
    ctx.arc(0, -54, 19, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-15, -65);
    ctx.lineTo(-13, -81);
    ctx.lineTo(-2, -69);
    ctx.moveTo(15, -65);
    ctx.lineTo(13, -81);
    ctx.lineTo(3, -69);
    ctx.stroke();

    ctx.fillStyle = "#f8dfbe";
    ctx.beginPath();
    ctx.ellipse(5, -49, 12, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = palette.deepInk;
    ctx.beginPath();
    ctx.arc(-5, -57, 2.5, 0, Math.PI * 2);
    ctx.arc(8, -57, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = palette.berry;
    ctx.beginPath();
    ctx.moveTo(13, -51);
    ctx.lineTo(19, -49);
    ctx.lineTo(13, -46);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = palette.teal;
    ctx.strokeStyle = palette.deepInk;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(-2, -71, 29, 8, -0.04, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-19, -72);
    ctx.quadraticCurveTo(-10, -96, 14, -76);
    ctx.lineTo(17, -69);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = palette.gold;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(11, -77);
    ctx.quadraticCurveTo(27, -94, 31, -110);
    ctx.stroke();

    drawBarbell(player);
    ctx.restore();
  }

  function drawBarbell(player) {
    ctx.save();
    const active = player.attackTimer > 0;
    if (active) {
      const progress = 1 - player.attackTimer / 0.27;
      ctx.translate(8, -35);
      ctx.rotate(-1.05 + progress * 1.9);
    } else {
      ctx.translate(-16, -37);
      ctx.rotate(-1.35);
    }

    ctx.strokeStyle = "#e2e8e5";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(-5, 0);
    ctx.lineTo(54, 0);
    ctx.stroke();
    ctx.fillStyle = palette.berry;
    ctx.strokeStyle = palette.deepInk;
    ctx.lineWidth = 3;
    ctx.fillRect(-12, -10, 10, 20);
    ctx.strokeRect(-12, -10, 10, 20);
    ctx.fillRect(52, -10, 10, 20);
    ctx.strokeRect(52, -10, 10, 20);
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

  function drawFrameAccents() {
    const vignette = ctx.createLinearGradient(0, 0, 0, HEIGHT);
    vignette.addColorStop(0, "rgba(16, 41, 58, 0.08)");
    vignette.addColorStop(0.7, "rgba(16, 41, 58, 0)");
    vignette.addColorStop(1, "rgba(16, 41, 58, 0.14)");
    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
  }

  function drawStar(x, y, radius, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = color;
    ctx.strokeStyle = palette.deepInk;
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let point = 0; point < 10; point += 1) {
      const angle = -Math.PI / 2 + (point * Math.PI) / 5;
      const length = point % 2 === 0 ? radius : radius * 0.45;
      const px = Math.cos(angle) * length;
      const py = Math.sin(angle) * length;
      if (point === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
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
    if (muted || audioContext) return;
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return;
    audioContext = new AudioContextClass();
  }

  function tone(frequency, duration, type = "sine", volume = 0.045, delay = 0) {
    if (muted) return;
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
    oscillator.connect(gain);
    gain.connect(audioContext.destination);
    oscillator.start(start);
    oscillator.stop(start + duration);
  }

  function playSound(name) {
    const sounds = {
      start: () => { tone(392, 0.12); tone(523, 0.16, "sine", 0.045, 0.1); },
      jump: () => tone(330, 0.12, "triangle", 0.035),
      swing: () => tone(170, 0.08, "sawtooth", 0.025),
      coin: () => { tone(740, 0.08, "sine", 0.04); tone(988, 0.12, "sine", 0.035, 0.06); },
      hit: () => tone(220, 0.11, "square", 0.035),
      stomp: () => tone(150, 0.12, "triangle", 0.05),
      hurt: () => { tone(170, 0.16, "sawtooth", 0.035); tone(120, 0.18, "triangle", 0.03, 0.08); },
      clang: () => tone(630, 0.12, "square", 0.025),
      boss: () => { tone(110, 0.3, "sawtooth", 0.035); tone(82, 0.35, "triangle", 0.04, 0.15); },
      summon: () => { tone(240, 0.22, "sine", 0.04); tone(360, 0.26, "sine", 0.035, 0.12); },
      warning: () => { tone(260, 0.11, "square", 0.03); tone(260, 0.11, "square", 0.03, 0.17); },
      slam: () => tone(72, 0.3, "sawtooth", 0.06),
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

    const gameKeys = [
      "ArrowLeft", "ArrowRight", "ArrowUp", "Space", "KeyA", "KeyD", "KeyW", "KeyF", "KeyJ", "KeyP", "Enter",
    ];
    if (gameKeys.includes(event.code)) event.preventDefault();

    if (event.code === "KeyP") {
      if (!event.repeat) togglePause();
      return;
    }

    if ((game.mode === "ready" || game.mode === "lost" || game.mode === "won") && ["Enter", "Space"].includes(event.code)) {
      if (!event.repeat) startGame();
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
        try {
          button.setPointerCapture?.(event.pointerId);
        } catch {
          // Synthetic accessibility tests may not create an active native pointer.
        }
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

    if (game.mode === "playing") updateGame(dt);
    if (game.mode === "victory") updateVictory(dt);
    draw();
    requestAnimationFrame(frame);
  }

  ui.startButton.addEventListener("click", startGame);
  ui.restartButton.addEventListener("click", startGame);
  ui.soundButton.addEventListener("click", () => {
    muted = !muted;
    ui.soundButton.setAttribute("aria-pressed", String(muted));
    ui.soundButton.setAttribute("aria-label", muted ? "Включить звук" : "Выключить звук");
    if (!muted) {
      ensureAudio();
      playSound("coin");
    }
    canvas.focus({ preventScroll: true });
  });

  window.addEventListener("keydown", handleKeyDown, { passive: false });
  window.addEventListener("keyup", handleKeyUp);
  window.addEventListener("blur", clearControls);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) togglePause(true);
  });
  bindTouchControls();
  updateHud();

  const testApi = Object.freeze({
    version: "1.0.0",
    snapshot: () => ({
      mode: game.mode,
      player: {
        x: Math.round(game.player.x),
        y: Math.round(game.player.y),
        vx: Math.round(game.player.vx),
        vy: Math.round(game.player.vy),
        health: game.health,
        grounded: game.player.grounded,
      },
      coins: game.collectedCoins,
      enemiesAlive: game.enemies.filter((enemy) => enemy.alive && !enemy.summoned).length,
      guardsAlive: countLivingGuards(),
      guards: game.enemies
        .filter((enemy) => enemy.summoned && enemy.alive)
        .map((enemy) => ({ x: Math.round(enemy.x), readyIn: Number(enemy.readyDelay.toFixed(2)) })),
      boss: {
        active: game.boss.active,
        state: game.boss.state,
        health: game.boss.health,
        shield: game.boss.shield,
      },
      checkpoint: game.checkpointIndex,
    }),
    selfCheck: () => ({
      coinCount: game.coins.length === TOTAL_COINS,
      regularEnemyCount: enemyBlueprints.length >= 4,
      exactGuardCount: GUARD_SPAWN_SLOTS.length === 5,
      hasBossArena: platforms.some((platform) => platform.x <= ARENA_START && platform.x + platform.w >= WORLD_WIDTH),
      hasFullRoadmapTeaser: document.querySelector("#nextLevelTeaser") !== null,
      hasChapterThreeShortcut: document.querySelector('a[href="level3.html"]') !== null,
      chimneysInsideRoofs: chimneyBlueprints.every((chimney) =>
        platforms.some(
          (platform) =>
            !platform.ledge &&
            platform.y === chimney.ground &&
            chimney.x - 5 >= platform.x + 12 &&
            chimney.x + 45 <= platform.x + platform.w - 12,
        ),
      ),
      chimneysClearRaisedTowers: chimneyBlueprints.every((chimney) =>
        platforms
          .filter((platform) => platform.ledge)
          .every((platform) => chimney.x + 45 <= platform.x || chimney.x - 5 >= platform.x + platform.w),
      ),
    }),
  });
  Object.defineProperty(window, "__CAT_GAME__", { value: testApi, configurable: false });

  if (new URLSearchParams(window.location.search).has("qa")) {
    const qaApi = Object.freeze({
      startAtBoss: () => {
        startGame();
        Object.assign(game.player, { x: ARENA_START + 42, y: 392, vx: 0, vy: 0, grounded: true });
        game.checkpointIndex = checkpoints.length - 1;
        beginBossFight();
        updateHud();
        return testApi.snapshot();
      },
    });
    Object.defineProperty(window, "__CAT_GAME_QA__", { value: qaApi, configurable: false });
  }

  requestAnimationFrame(frame);
})();
