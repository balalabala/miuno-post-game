(function () {
  const STORAGE_KEY = "little-post-save-v1";
  const CHARACTERS = {
    no: {
      id: "no",
      name: "小no",
      flavor: "长发、不戴眼镜、穿裙子的小女孩。温柔又元气，像把每一封信都抱在怀里。",
      intro: "小no 今天会把第一封信稳稳送到云端邮箱，路上也别忘了对软团怪挥一挥邮差包。",
      complete: "小no 把信和心意一起送到了目的地，邮箱都开心得亮了起来。",
      colors: { hair: "#5b355b", outfit: "#ff8fad", bag: "#e58e44" }
    },
    miu: {
      id: "miu",
      name: "小miu",
      flavor: "短卷发、戴眼镜的小男孩。聪明又机灵，总能记得每条路线和每位收件人。",
      intro: "小miu 已经把路线记在脑海里了，先去找露露拿信，再往东边一路跳过去。",
      complete: "小miu 熟练地完成了投递，连云端邮箱的回执声都像在夸他。",
      colors: { hair: "#6a4737", outfit: "#6fd2c2", bag: "#d88945" }
    }
  };

  const WORLD_TEMPLATE = {
    width: 2600,
    height: 540,
    gravity: 2000,
    platforms: [
      { x: 0, y: 430, w: 520, h: 110 },
      { x: 540, y: 360, w: 88, h: 22 },
      { x: 650, y: 450, w: 280, h: 90 },
      { x: 940, y: 325, w: 86, h: 20 },
      { x: 1020, y: 390, w: 300, h: 150 },
      { x: 1350, y: 330, w: 76, h: 18 },
      { x: 1440, y: 450, w: 280, h: 90 },
      { x: 1760, y: 300, w: 88, h: 20 },
      { x: 1850, y: 380, w: 310, h: 160 },
      { x: 2190, y: 260, w: 74, h: 18 },
      { x: 2280, y: 330, w: 280, h: 210 }
    ],
    clouds: [
      { x: 110, y: 72, s: 1.2 },
      { x: 380, y: 132, s: 0.9 },
      { x: 760, y: 94, s: 1.1 },
      { x: 1240, y: 70, s: 1.35 },
      { x: 1680, y: 126, s: 0.88 },
      { x: 2130, y: 96, s: 1.05 }
    ],
    enemies: [
      { x: 760, y: 410, w: 42, h: 36, minX: 690, maxX: 850, speed: 48, type: "mochi" },
      { x: 1540, y: 410, w: 44, h: 36, minX: 1470, maxX: 1670, speed: 56, type: "puff" }
    ],
    stars: [
      { x: 605, y: 320, r: 10, collected: false },
      { x: 1390, y: 292, r: 10, collected: false },
      { x: 2228, y: 224, r: 10, collected: false }
    ],
    signs: [
      { x: 324, y: 350, text: "先去找露露领信，再一路往东跳。" },
      { x: 1110, y: 348, text: "路上遇到软团怪时按 J 挥动邮差包。" }
    ],
    npc: { x: 178, y: 350, w: 48, h: 76, name: "露露" },
    mailbox: { x: 2406, y: 228, w: 72, h: 100 }
  };

  const screens = {
    title: document.getElementById("title-screen"),
    select: document.getElementById("select-screen"),
    game: document.getElementById("game-screen"),
    complete: document.getElementById("complete-screen")
  };

  const ui = {
    startButton: document.getElementById("start-button"),
    jumpSelectButton: document.getElementById("jump-select-button"),
    backToTitleButton: document.getElementById("back-to-title-button"),
    characterCards: Array.from(document.querySelectorAll(".character-card")),
    selectionSummary: document.getElementById("selection-summary"),
    confirmCharacterButton: document.getElementById("confirm-character-button"),
    hudCharacterName: document.getElementById("hud-character-name"),
    hudCharacterFlavor: document.getElementById("hud-character-flavor"),
    hudObjective: document.getElementById("hud-objective"),
    hudHearts: document.getElementById("hud-hearts"),
    hudTip: document.getElementById("hud-tip"),
    restartRunButton: document.getElementById("restart-run-button"),
    backToSelectButton: document.getElementById("back-to-select-button"),
    canvas: document.getElementById("game-canvas"),
    dialogueBanner: document.getElementById("dialogue-banner"),
    introOverlay: document.getElementById("intro-overlay"),
    introTitle: document.getElementById("intro-title"),
    introText: document.getElementById("intro-text"),
    launchRunButton: document.getElementById("launch-run-button"),
    completeTitle: document.getElementById("complete-title"),
    completeCopy: document.getElementById("complete-copy"),
    playAgainButton: document.getElementById("play-again-button"),
    changeCharacterButton: document.getElementById("change-character-button")
  };

  const ctx = ui.canvas.getContext("2d");

  const app = {
    currentScreen: "title",
    selectedCharacterId: null,
    game: null,
    animationFrameId: 0,
    lastTimestamp: 0,
    keys: { left: false, right: false },
    save: loadSave()
  };

  function loadSave() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch (error) {
      return {};
    }
  }

  function persistSave() {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(app.save));
    } catch (error) {
      // Keep the prototype playable even if storage is blocked.
    }
  }

  function cloneWorld() {
    return {
      width: WORLD_TEMPLATE.width,
      height: WORLD_TEMPLATE.height,
      gravity: WORLD_TEMPLATE.gravity,
      platforms: WORLD_TEMPLATE.platforms.map((platform) => ({ ...platform })),
      clouds: WORLD_TEMPLATE.clouds.map((cloud) => ({ ...cloud })),
      enemies: WORLD_TEMPLATE.enemies.map((enemy) => ({ ...enemy, dir: 1, alive: true })),
      stars: WORLD_TEMPLATE.stars.map((star) => ({ ...star })),
      signs: WORLD_TEMPLATE.signs.map((sign) => ({ ...sign })),
      npc: { ...WORLD_TEMPLATE.npc },
      mailbox: { ...WORLD_TEMPLATE.mailbox }
    };
  }

  function createGameState(character) {
    return {
      world: cloneWorld(),
      running: false,
      time: 0,
      cameraX: 0,
      questStage: "talk",
      objective: "前往营地管理员露露旁边，按 E 领取今天的第一封信。",
      interactionHint: "靠近露露后按 E 对话。",
      currentInteractable: null,
      dialogueTimer: 0,
      finishTimer: 0,
      starsCollected: 0,
      character,
      player: {
        x: 90,
        y: 340,
        w: 42,
        h: 70,
        vx: 0,
        vy: 0,
        speed: 290,
        accel: 2200,
        decel: 2700,
        jumpForce: 720,
        onGround: false,
        facing: 1,
        attackTimer: 0,
        attackCooldown: 0,
        invulnTimer: 0,
        jumpQueued: false,
        maxHp: 3,
        hp: 3,
        checkpoint: { x: 90, y: 340 }
      }
    };
  }

  function setScreen(screenName) {
    app.currentScreen = screenName;
    Object.entries(screens).forEach(([name, element]) => {
      element.classList.toggle("active", name === screenName);
    });
  }

  function updateSelectionUI() {
    ui.characterCards.forEach((card) => {
      card.classList.toggle("selected", card.dataset.character === app.selectedCharacterId);
    });

    if (!app.selectedCharacterId) {
      ui.selectionSummary.textContent = "请选择一个主角开始今天的送信任务。";
      ui.confirmCharacterButton.disabled = true;
      return;
    }

    const character = CHARACTERS[app.selectedCharacterId];
    ui.selectionSummary.textContent = `${character.name} 已准备好。${character.flavor}`;
    ui.confirmCharacterButton.disabled = false;
  }

  function selectCharacter(characterId) {
    app.selectedCharacterId = characterId;
    app.save.lastCharacter = characterId;
    persistSave();
    updateSelectionUI();
  }

  function showDialogue(message, seconds) {
    if (!app.game) {
      return;
    }
    app.game.dialogueTimer = seconds;
    ui.dialogueBanner.textContent = message;
    ui.dialogueBanner.classList.add("visible");
  }

  function hideDialogue() {
    ui.dialogueBanner.classList.remove("visible");
  }

  function startNewRun() {
    if (!app.selectedCharacterId) {
      return;
    }

    const character = CHARACTERS[app.selectedCharacterId];
    app.game = createGameState(character);
    app.lastTimestamp = 0;

    ui.hudCharacterName.textContent = `${character.name} 的送信手册`;
    ui.hudCharacterFlavor.textContent = character.flavor;
    ui.introTitle.textContent = `${character.name} 准备出发`;
    ui.introText.textContent = character.intro;
    ui.introOverlay.classList.add("active");

    updateHud();
    setScreen("game");
    ensureLoop();
    renderGame();
  }

  function beginRun() {
    if (!app.game) {
      return;
    }
    app.game.running = true;
    ui.introOverlay.classList.remove("active");
    showDialogue("露露：小邮差，先来拿上今天的第一封信吧。", 4);
  }

  function finishRun() {
    if (!app.game) {
      return;
    }
    app.save.lastCharacter = app.selectedCharacterId;
    app.save.bestStars = Math.max(app.save.bestStars || 0, app.game.starsCollected);
    app.save.completions = (app.save.completions || 0) + 1;
    persistSave();

    ui.completeTitle.textContent = `${app.game.character.name} 完成了第一封送信`;
    ui.completeCopy.textContent = `${app.game.character.complete} 本次顺手收集了 ${app.game.starsCollected} 枚星星邮票，累计试运行投递 ${app.save.completions} 次。`;
    setScreen("complete");
  }

  function restartCurrentRun() {
    startNewRun();
  }

  function returnToSelect() {
    app.game = null;
    hideDialogue();
    setScreen("select");
  }

  function ensureLoop() {
    if (!app.animationFrameId) {
      app.animationFrameId = window.requestAnimationFrame(gameLoop);
    }
  }

  function gameLoop(timestamp) {
    app.animationFrameId = 0;

    if (app.currentScreen !== "game" || !app.game) {
      return;
    }

    if (!app.lastTimestamp) {
      app.lastTimestamp = timestamp;
    }

    const delta = Math.min((timestamp - app.lastTimestamp) / 1000, 0.033);
    app.lastTimestamp = timestamp;

    if (app.game.running) {
      updateGame(delta);
    } else {
      app.game.time += delta;
      updateDialogue(delta);
      if (app.game.finishTimer > 0) {
        app.game.finishTimer -= delta;
        if (app.game.finishTimer <= 0) {
          finishRun();
          return;
        }
      }
    }

    renderGame();
    ensureLoop();
  }

  function updateGame(delta) {
    const game = app.game;
    const player = game.player;

    game.time += delta;
    updateDialogue(delta);

    const moveInput = Number(app.keys.right) - Number(app.keys.left);
    const targetVelocity = moveInput * player.speed;
    const accel = moveInput === 0 ? player.decel : player.accel;
    player.vx = approach(player.vx, targetVelocity, accel * delta);

    if (moveInput !== 0) {
      player.facing = moveInput > 0 ? 1 : -1;
    }

    if (player.jumpQueued && player.onGround) {
      player.vy = -player.jumpForce;
      player.onGround = false;
    }
    player.jumpQueued = false;

    player.vy += game.world.gravity * delta;
    moveEntityHorizontally(player, delta, game.world.platforms);
    moveEntityVertically(player, delta, game.world.platforms);

    if (player.x < 0) {
      player.x = 0;
      player.vx = 0;
    }
    if (player.x + player.w > game.world.width) {
      player.x = game.world.width - player.w;
      player.vx = 0;
    }

    if (player.attackCooldown > 0) {
      player.attackCooldown -= delta;
    }
    if (player.attackTimer > 0) {
      player.attackTimer -= delta;
    }
    if (player.invulnTimer > 0) {
      player.invulnTimer -= delta;
    }

    if (player.y > game.world.height + 180) {
      respawnPlayer("掉下云岛了，露露把你接回了营地。");
    }

    updateEnemies(delta);
    updateStars();
    updateInteractable();
    updateCamera();
    updateQuestHints();
    updateHud();
  }

  function updateDialogue(delta) {
    if (!app.game) {
      return;
    }
    if (app.game.dialogueTimer > 0) {
      app.game.dialogueTimer -= delta;
      if (app.game.dialogueTimer <= 0) {
        hideDialogue();
      }
    }
  }

  function updateEnemies(delta) {
    const game = app.game;
    const player = game.player;

    game.world.enemies.forEach((enemy) => {
      if (!enemy.alive) {
        return;
      }

      enemy.x += enemy.speed * enemy.dir * delta;
      if (enemy.x < enemy.minX) {
        enemy.x = enemy.minX;
        enemy.dir = 1;
      }
      if (enemy.x + enemy.w > enemy.maxX) {
        enemy.x = enemy.maxX - enemy.w;
        enemy.dir = -1;
      }

      if (player.attackTimer > 0 && rectsOverlap(getAttackBox(player), enemy)) {
        enemy.alive = false;
        showDialogue("软团怪啪嗒一声散成了棉花糖云。", 1.8);
      }

      if (enemy.alive && player.invulnTimer <= 0 && rectsOverlap(player, enemy)) {
        player.hp -= 1;
        player.invulnTimer = 1.2;
        player.vx = -player.facing * 180;
        player.vy = -260;

        if (player.hp <= 0) {
          respawnPlayer("你被软团怪撞回营地了，先喘口气再出发。");
        } else {
          showDialogue("被软团怪蹭到了，先站稳再继续。", 1.5);
        }
      }
    });
  }

  function updateStars() {
    const game = app.game;
    game.world.stars.forEach((star) => {
      if (star.collected) {
        return;
      }

      const starRect = { x: star.x - star.r, y: star.y - star.r, w: star.r * 2, h: star.r * 2 };
      if (rectsOverlap(game.player, starRect)) {
        star.collected = true;
        game.starsCollected += 1;
        showDialogue("捡到一枚星星邮票。", 1.4);
      }
    });
  }

  function updateInteractable() {
    const game = app.game;
    const player = game.player;
    const candidates = [
      { type: "npc", target: game.world.npc },
      { type: "mailbox", target: game.world.mailbox },
      ...game.world.signs.map((sign) => ({ type: "sign", target: { x: sign.x, y: sign.y, w: 28, h: 60, text: sign.text } }))
    ];

    let nearest = null;
    let nearestDistance = Number.POSITIVE_INFINITY;

    candidates.forEach((candidate) => {
      const centerX = candidate.target.x + candidate.target.w / 2;
      const distance = Math.abs(centerX - (player.x + player.w / 2));
      const verticalOk = Math.abs(candidate.target.y - player.y) < 140;
      if (distance < 94 && verticalOk && distance < nearestDistance) {
        nearest = candidate;
        nearestDistance = distance;
      }
    });

    game.currentInteractable = nearest;
  }

  function updateCamera() {
    const game = app.game;
    const target = game.player.x + game.player.w / 2 - ui.canvas.width / 2;
    game.cameraX = clamp(target, 0, game.world.width - ui.canvas.width);
  }

  function updateQuestHints() {
    const game = app.game;
    if (game.currentInteractable?.type === "npc" && game.questStage === "talk") {
      game.interactionHint = "按 E 和露露对话，领取信件。";
      return;
    }
    if (game.currentInteractable?.type === "mailbox" && game.questStage === "deliver") {
      game.interactionHint = "按 E 将信件投入云端邮箱。";
      return;
    }
    if (game.currentInteractable?.type === "sign") {
      game.interactionHint = "按 E 看看路牌提示。";
      return;
    }
    if (game.questStage === "talk") {
      game.interactionHint = "先找到营地左侧的露露。";
    } else if (game.questStage === "deliver") {
      game.interactionHint = "继续向右前进，把信送到云端邮箱。";
    } else {
      game.interactionHint = "任务完成，准备下一趟旅程。";
    }
  }

  function updateHud() {
    if (!app.game) {
      return;
    }
    ui.hudObjective.textContent = app.game.objective;
    ui.hudHearts.textContent = Array.from({ length: app.game.player.maxHp }, (_, index) =>
      index < app.game.player.hp ? "♥" : "♡"
    ).join(" ");
    ui.hudTip.textContent = `${app.game.interactionHint} 已收集星星邮票 ${app.game.starsCollected}/3。`;
  }

  function moveEntityHorizontally(entity, delta, platforms) {
    entity.x += entity.vx * delta;
    platforms.forEach((platform) => {
      if (!rectsOverlap(entity, platform)) {
        return;
      }
      if (entity.vx > 0) {
        entity.x = platform.x - entity.w;
      } else if (entity.vx < 0) {
        entity.x = platform.x + platform.w;
      }
      entity.vx = 0;
    });
  }

  function moveEntityVertically(entity, delta, platforms) {
    entity.onGround = false;
    entity.y += entity.vy * delta;
    platforms.forEach((platform) => {
      if (!rectsOverlap(entity, platform)) {
        return;
      }
      if (entity.vy > 0) {
        entity.y = platform.y - entity.h;
        entity.vy = 0;
        entity.onGround = true;
      } else if (entity.vy < 0) {
        entity.y = platform.y + platform.h;
        entity.vy = 0;
      }
    });
  }

  function tryInteract() {
    if (!app.game || !app.game.running || !app.game.currentInteractable) {
      return;
    }

    const game = app.game;
    const interactable = game.currentInteractable;

    if (interactable.type === "npc") {
      if (game.questStage === "talk") {
        game.questStage = "deliver";
        game.objective = "把第一封信送到最右侧的云端邮箱，路上遇怪可按 J 攻击。";
        showDialogue("露露：信在这儿。穿过云岛，把它送到东边尽头的邮箱吧。", 4.2);
      } else {
        showDialogue("露露：别担心，邮箱就在东边，慢慢跳过去就好。", 3.2);
      }
      updateHud();
      return;
    }

    if (interactable.type === "mailbox") {
      if (game.questStage === "deliver") {
        game.questStage = "complete";
        game.objective = "第一封信已经投递完成。";
        game.interactionHint = "这趟旅程圆满结束。";
        game.running = false;
        game.finishTimer = 1.5;
        showDialogue("云端邮箱：叮咚，第一封信顺利签收。", 2.4);
      } else {
        showDialogue("得先去露露那儿拿到信件，邮箱才会开口收件。", 2.8);
      }
      updateHud();
      return;
    }

    if (interactable.type === "sign") {
      showDialogue(`路牌：${interactable.target.text}`, 3.2);
    }
  }

  function tryAttack() {
    if (!app.game || !app.game.running) {
      return;
    }
    if (app.game.player.attackCooldown > 0) {
      return;
    }
    app.game.player.attackCooldown = 0.34;
    app.game.player.attackTimer = 0.16;
  }

  function respawnPlayer(message) {
    if (!app.game) {
      return;
    }
    const player = app.game.player;
    player.x = player.checkpoint.x;
    player.y = player.checkpoint.y;
    player.vx = 0;
    player.vy = 0;
    player.hp = player.maxHp;
    player.invulnTimer = 1;
    showDialogue(message, 2.6);
    updateHud();
  }

  function renderGame() {
    if (!app.game) {
      return;
    }

    const game = app.game;
    const { width, height } = ui.canvas;
    ctx.clearRect(0, 0, width, height);

    drawSky(width, height);
    drawClouds(game.world.clouds, game.cameraX);

    ctx.save();
    ctx.translate(-game.cameraX, 0);
    drawSunRibbon();
    game.world.platforms.forEach(drawPlatform);
    drawCamp(game.world.npc);
    game.world.signs.forEach(drawSign);
    drawMailbox(game.world.mailbox, game.questStage === "complete");
    game.world.stars.forEach(drawStar);
    game.world.enemies.forEach(drawEnemy);
    drawNpc(game.world.npc);
    drawPlayer(game.player, game.character, game.time);
    if (game.currentInteractable) {
      drawInteractionPrompt(game.currentInteractable);
    }
    ctx.restore();

    drawForegroundSparkles(game.time);
  }

  function drawSky(width, height) {
    const gradient = ctx.createLinearGradient(0, 0, 0, height);
    gradient.addColorStop(0, "#c8f6ff");
    gradient.addColorStop(0.55, "#eafcff");
    gradient.addColorStop(1, "#fff8ef");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, height);
  }

  function drawClouds(clouds, cameraX) {
    clouds.forEach((cloud, index) => {
      const x = cloud.x - cameraX * (0.18 + (index % 3) * 0.04);
      drawCloud(x, cloud.y, cloud.s);
    });
  }

  function drawCloud(x, y, scale) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    ctx.fillStyle = "rgba(255,255,255,0.92)";
    drawCircle(0, 0, 28);
    drawCircle(30, -12, 24);
    drawCircle(64, -2, 22);
    ctx.fillRect(0, 0, 68, 26);
    ctx.restore();
  }

  function drawSunRibbon() {
    const gradient = ctx.createLinearGradient(0, 60, 0, 220);
    gradient.addColorStop(0, "rgba(255, 240, 200, 0.45)");
    gradient.addColorStop(1, "rgba(255, 240, 200, 0)");
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(300, 70, 60, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(240, 70, 120, 180);
  }

  function drawPlatform(platform) {
    ctx.fillStyle = "#b98457";
    fillRoundedRect(platform.x, platform.y + 10, platform.w, platform.h - 10, 20);
    ctx.fillStyle = "#91db9f";
    fillRoundedRect(platform.x, platform.y, platform.w, Math.min(platform.h, 24), 20);
    ctx.fillStyle = "rgba(255,255,255,0.28)";
    for (let x = platform.x + 14; x < platform.x + platform.w - 14; x += 38) {
      drawCircle(x, platform.y + 8, 5);
    }
  }

  function drawCamp() {
    const baseX = 60;
    const baseY = 344;
    ctx.fillStyle = "#ffd3b3";
    fillRoundedRect(baseX, baseY, 124, 82, 18);
    ctx.fillStyle = "#ff8ea5";
    ctx.beginPath();
    ctx.moveTo(baseX - 12, baseY + 10);
    ctx.lineTo(baseX + 62, baseY - 42);
    ctx.lineTo(baseX + 136, baseY + 10);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#f9f0dc";
    fillRoundedRect(baseX + 44, baseY + 30, 34, 52, 14);
    ctx.fillStyle = "#ffb347";
    drawCircle(154, 408, 10);
    ctx.fillStyle = "#ffd86f";
    drawCircle(158, 404, 6);
  }

  function drawNpc(npc) {
    ctx.save();
    ctx.translate(npc.x + npc.w / 2, npc.y + npc.h);
    ctx.fillStyle = "#65443b";
    ctx.fillRect(-2, -8, 4, 8);
    ctx.fillStyle = "#f5b17c";
    fillRoundedRect(-18, -40, 36, 40, 14);
    ctx.fillStyle = "#ffd8c4";
    drawCircle(0, -48, 16);
    ctx.fillStyle = "#66433c";
    drawCircle(0, -56, 18);
    ctx.fillStyle = "#3a2f46";
    drawCircle(-5, -48, 2);
    drawCircle(5, -48, 2);
    ctx.restore();
  }

  function drawMailbox(mailbox, active) {
    ctx.save();
    ctx.translate(mailbox.x, mailbox.y);
    ctx.fillStyle = active ? "#ffb6d2" : "#72bfff";
    fillRoundedRect(0, 0, mailbox.w, mailbox.h, 20);
    ctx.fillStyle = "#254f87";
    fillRoundedRect(14, 24, mailbox.w - 28, 10, 999);
    ctx.fillRect(mailbox.w / 2 - 6, mailbox.h - 6, 12, 44);
    ctx.fillStyle = active ? "#fff4c7" : "#16335d";
    drawCircle(24, 58, 4);
    drawCircle(mailbox.w - 24, 58, 4);
    ctx.strokeStyle = active ? "#fff4c7" : "#16335d";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(mailbox.w / 2, 64, 14, 0, Math.PI);
    ctx.stroke();
    ctx.restore();
  }

  function drawSign(sign) {
    ctx.fillStyle = "#765a4d";
    ctx.fillRect(sign.x + 10, sign.y + 22, 6, 48);
    ctx.fillStyle = "#ffe9b8";
    fillRoundedRect(sign.x, sign.y, 28, 24, 8);
  }

  function drawStar(star) {
    if (star.collected) {
      return;
    }
    ctx.save();
    ctx.translate(star.x, star.y + Math.sin(app.game.time * 3 + star.x * 0.01) * 5);
    ctx.fillStyle = "#ffd76c";
    drawStarShape(0, 0, star.r, star.r / 2);
    ctx.fill();
    ctx.restore();
  }

  function drawEnemy(enemy) {
    if (!enemy.alive) {
      return;
    }
    ctx.save();
    ctx.translate(enemy.x + enemy.w / 2, enemy.y + enemy.h / 2);
    const squish = Math.sin(app.game.time * 8 + enemy.x * 0.04) * 2;
    ctx.fillStyle = enemy.type === "mochi" ? "#ffb6d2" : "#a6e9d8";
    fillRoundedRect(-enemy.w / 2, -enemy.h / 2 + squish, enemy.w, enemy.h - squish, 16);
    ctx.fillStyle = "#473b55";
    drawCircle(-8, -4, 3);
    drawCircle(8, -4, 3);
    ctx.strokeStyle = "#473b55";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 6, 8, 0.15, Math.PI - 0.15);
    ctx.stroke();
    ctx.restore();
  }

  function drawPlayer(player, character, time) {
    if (player.invulnTimer > 0 && Math.floor(player.invulnTimer * 18) % 2 === 0) {
      return;
    }

    ctx.save();
    ctx.translate(player.x + player.w / 2, player.y + player.h);
    if (player.facing < 0) {
      ctx.scale(-1, 1);
    }

    const stride = player.onGround ? Math.sin(time * 12) * Math.min(6, Math.abs(player.vx) / 40) : 0;

    ctx.strokeStyle = "#58424d";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-8, -4);
    ctx.lineTo(-8 + stride, 12);
    ctx.moveTo(8, -4);
    ctx.lineTo(8 - stride, 12);
    ctx.stroke();

    ctx.fillStyle = character.colors.hair;
    if (character.id === "no") {
      ctx.beginPath();
      ctx.moveTo(-20, -86);
      ctx.quadraticCurveTo(0, -116, 20, -86);
      ctx.lineTo(20, -34);
      ctx.quadraticCurveTo(0, -14, -20, -34);
      ctx.closePath();
      ctx.fill();
    } else {
      drawCircle(0, -76, 24);
      drawCircle(-15, -78, 12);
      drawCircle(14, -78, 12);
    }

    ctx.fillStyle = "#ffd8c4";
    drawCircle(0, -68, 20);

    if (character.id === "miu") {
      ctx.strokeStyle = "#394f70";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(-8, -68, 6, 0, Math.PI * 2);
      ctx.arc(8, -68, 6, 0, Math.PI * 2);
      ctx.moveTo(-2, -68);
      ctx.lineTo(2, -68);
      ctx.stroke();
    }

    ctx.fillStyle = character.colors.outfit;
    if (character.id === "no") {
      ctx.beginPath();
      ctx.moveTo(-18, -44);
      ctx.lineTo(18, -44);
      ctx.lineTo(24, -4);
      ctx.lineTo(-24, -4);
      ctx.closePath();
      ctx.fill();
    } else {
      fillRoundedRect(-18, -44, 36, 34, 12);
      ctx.fillStyle = "#eff7ff";
      fillRoundedRect(-18, -12, 36, 12, 8);
      ctx.fillStyle = character.colors.outfit;
    }

    ctx.strokeStyle = "#58424d";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-18, -30);
    ctx.lineTo(-30, -8 + stride * 0.35);
    ctx.moveTo(18, -30);
    ctx.lineTo(30, -8 - stride * 0.35);
    ctx.stroke();

    ctx.fillStyle = character.colors.bag;
    fillRoundedRect(2, -34, 20, 24, 8);
    ctx.strokeStyle = "#d07d36";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-8, -36);
    ctx.lineTo(18, -18);
    ctx.stroke();

    ctx.fillStyle = "#473b55";
    drawCircle(-6, -70, 2);
    drawCircle(6, -70, 2);
    ctx.beginPath();
    ctx.arc(0, -60, 6, 0.2, Math.PI - 0.2);
    ctx.fill();

    if (player.attackTimer > 0) {
      ctx.strokeStyle = "rgba(255, 208, 92, 0.95)";
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.arc(16, -26, 28, -1.1, 0.8);
      ctx.stroke();
    }

    ctx.restore();
  }

  function drawInteractionPrompt(interactable) {
    const x = interactable.target.x + interactable.target.w / 2;
    const y = interactable.target.y - 22 + Math.sin(app.game.time * 6) * 4;
    ctx.save();
    ctx.fillStyle = "rgba(255,255,255,0.95)";
    fillRoundedRect(x - 22, y - 18, 44, 26, 12);
    ctx.fillStyle = "#d1578a";
    ctx.font = "bold 16px Segoe UI";
    ctx.textAlign = "center";
    ctx.fillText("E", x, y);
    ctx.restore();
  }

  function drawForegroundSparkles(time) {
    ctx.save();
    ctx.fillStyle = "rgba(255, 255, 255, 0.45)";
    for (let i = 0; i < 6; i += 1) {
      const x = 120 + i * 150 + Math.sin(time * 0.5 + i) * 18;
      const y = 34 + (i % 3) * 16 + Math.cos(time * 0.8 + i) * 8;
      drawCircle(x, y, 2 + (i % 2));
    }
    ctx.restore();
  }

  function getAttackBox(player) {
    return {
      x: player.facing > 0 ? player.x + player.w - 4 : player.x - 34,
      y: player.y + 10,
      w: 34,
      h: 42
    };
  }

  function rectsOverlap(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  }

  function fillRoundedRect(x, y, w, h, r) {
    const radius = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.lineTo(x + w - radius, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
    ctx.lineTo(x + w, y + h - radius);
    ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
    ctx.lineTo(x + radius, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
    ctx.lineTo(x, y + radius);
    ctx.quadraticCurveTo(x, y, x + radius, y);
    ctx.closePath();
    ctx.fill();
  }

  function drawCircle(x, y, r) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawStarShape(x, y, outerRadius, innerRadius) {
    const spikes = 5;
    let rotation = Math.PI / 2 * 3;
    const step = Math.PI / spikes;
    ctx.beginPath();
    ctx.moveTo(x, y - outerRadius);
    for (let i = 0; i < spikes; i += 1) {
      ctx.lineTo(x + Math.cos(rotation) * outerRadius, y + Math.sin(rotation) * outerRadius);
      rotation += step;
      ctx.lineTo(x + Math.cos(rotation) * innerRadius, y + Math.sin(rotation) * innerRadius);
      rotation += step;
    }
    ctx.closePath();
  }

  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

  function approach(current, target, amount) {
    if (current < target) {
      return Math.min(current + amount, target);
    }
    if (current > target) {
      return Math.max(current - amount, target);
    }
    return current;
  }

  function handleKeyChange(event, isPressed) {
    const code = event.code;
    if (["ArrowLeft", "ArrowRight", "ArrowUp", "Space", "KeyA", "KeyD", "KeyW", "KeyJ", "KeyE"].includes(code)) {
      event.preventDefault();
    }

    if (code === "ArrowLeft" || code === "KeyA") {
      app.keys.left = isPressed;
    }
    if (code === "ArrowRight" || code === "KeyD") {
      app.keys.right = isPressed;
    }

    if (!app.game || app.currentScreen !== "game" || !app.game.running) {
      return;
    }

    if (isPressed && !event.repeat && (code === "ArrowUp" || code === "KeyW" || code === "Space")) {
      app.game.player.jumpQueued = true;
    }
    if (isPressed && !event.repeat && code === "KeyJ") {
      tryAttack();
    }
    if (isPressed && !event.repeat && code === "KeyE") {
      tryInteract();
    }
  }

  ui.startButton.addEventListener("click", () => setScreen("select"));
  ui.jumpSelectButton.addEventListener("click", () => setScreen("select"));
  ui.backToTitleButton.addEventListener("click", () => setScreen("title"));
  ui.characterCards.forEach((card) => card.addEventListener("click", () => selectCharacter(card.dataset.character)));
  ui.confirmCharacterButton.addEventListener("click", startNewRun);
  ui.restartRunButton.addEventListener("click", restartCurrentRun);
  ui.backToSelectButton.addEventListener("click", returnToSelect);
  ui.launchRunButton.addEventListener("click", beginRun);
  ui.playAgainButton.addEventListener("click", restartCurrentRun);
  ui.changeCharacterButton.addEventListener("click", returnToSelect);

  window.addEventListener("keydown", (event) => handleKeyChange(event, true));
  window.addEventListener("keyup", (event) => handleKeyChange(event, false));
  window.addEventListener("blur", () => {
    app.keys.left = false;
    app.keys.right = false;
  });

  app.selectedCharacterId = app.save.lastCharacter || "no";
  updateSelectionUI();
  setScreen("title");
})();
