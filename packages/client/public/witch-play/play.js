void (async function graveyardRun() {
const canvas = document.getElementById("view");
const fx = document.getElementById("fx");
const boss = document.getElementById("boss");
const ui = document.getElementById("ui");
const witch = document.getElementById("witch");
if (!canvas || !fx || !boss || !ui || !witch) throw new Error("missing stage");

const ctx = canvas.getContext("2d");
const fxCtx = fx.getContext("2d");
const bossCtx = boss.getContext("2d");
const uiCtx = ui.getContext("2d");

const GROUND = 430;
const DISPLAY_H = 132;
const RUN = 150;
const GRAV = 520;
const JUMP_V = -280;

const PLAY = ["idle", "run", "jump", "cast"];

const keys = new Set();
let facing = 1;
let x = 220;
let footY = GROUND;
let vy = 0;
let grounded = true;
let mode = "idle";

window.addEventListener("keydown", (e) => {
  if ([" ", "ArrowUp", "ArrowLeft", "ArrowRight", "e", "E"].includes(e.key)) e.preventDefault();
  keys.add(e.key.toLowerCase());
  if (e.code === "Space") keys.add(" ");
});
window.addEventListener("keyup", (e) => {
  keys.delete(e.key.toLowerCase());
  if (e.code === "Space") keys.delete(" ");
});

const touchBar = document.getElementById("touch-controls");

function bindTouchButton(id, ...keyNames) {
  const el = document.getElementById(id);
  if (!el) return;
  const press = (e) => {
    e.preventDefault();
    for (const k of keyNames) keys.add(k);
  };
  const release = (e) => {
    e.preventDefault();
    for (const k of keyNames) keys.delete(k);
  };
  el.addEventListener("pointerdown", press);
  el.addEventListener("pointerup", release);
  el.addEventListener("pointercancel", release);
  el.addEventListener("pointerleave", release);
}

bindTouchButton("touch-left", "a");
bindTouchButton("touch-right", "d");
bindTouchButton("touch-jump", " ", "w");
bindTouchButton("touch-cast", "e");

function syncTouchBar() {
  if (!touchBar) return;
  const active = phase !== "title";
  touchBar.hidden = !active;
  touchBar.dataset.active = active ? "true" : "false";
}

function wantsLeft() {
  return keys.has("a") || keys.has("arrowleft");
}
function wantsRight() {
  return keys.has("d") || keys.has("arrowright");
}
function wantsJump() {
  return keys.has(" ") || keys.has("w") || keys.has("arrowup");
}
function wantsCast() {
  return keys.has("e");
}

const GIF_FILES = {
  idle: "witch_idle.gif",
  run: "witch_walking_slightly_faster.gif",
  jump: "witch_jumping_takeoff.gif",
  cast: "witch_casting.gif",
};

function loadGif(file) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve({ img, url: img.src });
    img.onerror = () => reject(new Error(file));
    img.src = `./gifs/${file}`;
  });
}

const clips = {};
let lastMode = "";

function show(name) {
  if (phase === "down") return;
  mode = name;
  const clip = clips[name];
  if (!clip) return;
  if (lastMode === name) return;
  lastMode = name;
  witch.src = clip.url;
}

const FOOT_ROW = { idle: 582, run: 582, cast: 542, jump: 555 };
const PATH_ROW = 468;
const GRASS_ROW = 298;
const MINISTER_X = 170;

function loadLayer(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(src));
    img.src = src;
  });
}

function keyNearBlack(img, threshold = 16) {
  const c = document.createElement("canvas");
  c.width = img.naturalWidth;
  c.height = img.naturalHeight;
  const x = c.getContext("2d");
  x.drawImage(img, 0, 0);
  const data = x.getImageData(0, 0, c.width, c.height);
  const d = data.data;
  for (let i = 0; i < d.length; i += 4) {
    if (d[i] <= threshold && d[i + 1] <= threshold && d[i + 2] <= threshold) d[i + 3] = 0;
  }
  x.putImageData(data, 0, 0);
  return c;
}

let sky = null;
let background = null;
let ground = null;
let ministerClosed = null;
let ministerOpen = null;
let fireballImg = null;

const FONT = {
  A: ["01110", "10001", "10001", "11111", "10001", "10001", "10001"],
  D: ["11110", "10001", "10001", "10001", "10001", "10001", "11110"],
  E: ["11111", "10000", "10000", "11110", "10000", "10000", "11111"],
  R: ["11110", "10001", "10001", "11110", "10100", "10010", "10001"],
  B: ["11110", "10001", "10001", "11110", "10001", "10001", "11110"],
  C: ["01111", "10000", "10000", "10000", "10000", "10000", "01111"],
  F: ["11111", "10000", "10000", "11110", "10000", "10000", "10000"],
  G: ["01110", "10001", "10000", "10111", "10001", "10001", "01110"],
  H: ["10001", "10001", "10001", "11111", "10001", "10001", "10001"],
  I: ["01110", "00100", "00100", "00100", "00100", "00100", "01110"],
  J: ["00111", "00010", "00010", "00010", "10010", "10010", "01100"],
  K: ["10001", "10010", "10100", "11000", "10100", "10010", "10001"],
  L: ["10000", "10000", "10000", "10000", "10000", "10000", "11111"],
  M: ["10001", "11011", "10101", "10101", "10001", "10001", "10001"],
  N: ["10001", "11001", "10101", "10011", "10001", "10001", "10001"],
  O: ["01110", "10001", "10001", "10001", "10001", "10001", "01110"],
  P: ["11110", "10001", "10001", "11110", "10000", "10000", "10000"],
  S: ["01111", "10000", "10000", "01110", "00001", "00001", "11110"],
  T: ["11111", "00100", "00100", "00100", "00100", "00100", "00100"],
  U: ["10001", "10001", "10001", "10001", "10001", "10001", "01110"],
  V: ["10001", "10001", "10001", "10001", "10001", "01010", "00100"],
  W: ["10001", "10001", "10001", "10101", "10101", "10101", "01010"],
  Y: ["10001", "10001", "01010", "00100", "00100", "00100", "00100"],
  "!": ["00100", "00100", "00100", "00100", "00100", "00000", "00100"],
  ".": ["00000", "00000", "00000", "00000", "00000", "01100", "01100"],
  " ": ["00000", "00000", "00000", "00000", "00000", "00000", "00000"],
  1: ["00100", "01100", "00100", "00100", "00100", "00100", "01110"],
  2: ["01110", "10001", "00001", "00010", "00100", "01000", "11111"],
  3: ["11110", "00001", "00001", "01110", "00001", "00001", "11110"],
};

const COUNTDOWN = [
  { text: "READY", hold: 0.8, gap: 0.34 },
  { text: "3", hold: 0.62, gap: 0.28 },
  { text: "2", hold: 0.62, gap: 0.28 },
  { text: "1", hold: 0.62, gap: 0.28 },
];

let phase = "title";
let ministerHp = 45;
let explodeT = 0;
const sparks = [];
const bgm = new Audio();
bgm.preload = "none";
bgm.loop = true;
bgm.volume = 0.9;

const AUDIO_MUTE_KEY = "wh-minigame-audio-muted";

function readAudioMuted() {
  try {
    return localStorage.getItem(AUDIO_MUTE_KEY) === "1";
  } catch {
    return false;
  }
}

let audioMuted = readAudioMuted();

const actx = new AudioContext();
const masterGain = actx.createGain();
masterGain.gain.value = audioMuted ? 0 : 1;
masterGain.connect(actx.destination);

const sfxBuf = {};
const sfxNode = {};

function stopAllSfx() {
  for (const name of Object.keys(sfxNode)) {
    try {
      sfxNode[name]?.stop();
    } catch {
      /* already ended */
    }
    delete sfxNode[name];
  }
}
const sfxLoad = Promise.all(
  [
    ["cast", "./audio/spell_cast.mp3"],
    ["land", "./audio/spell_landed.mp3"],
    ["lightning", "./audio/lightning_effect.mp3"],
    ["mouth", "./audio/minister_myaah.mp3"],
  ].map(async ([name, url]) => {
    const res = await fetch(url);
    sfxBuf[name] = await actx.decodeAudioData(await res.arrayBuffer());
  })
);

function playSfx(name) {
  if (audioMuted) return;
  const buf = sfxBuf[name];
  if (!buf) return;
  if (actx.state === "suspended") actx.resume();
  const prev = sfxNode[name];
  if (prev) {
    try { prev.stop(); } catch { /* already ended */ }
  }
  const src = actx.createBufferSource();
  src.buffer = buf;
  const gain = actx.createGain();
  gain.gain.value = 0.62;
  src.connect(gain).connect(masterGain);
  src.start(0);
  sfxNode[name] = src;
}

function resetBgm() {
  musicOn = true;
  bgm.muted = audioMuted;
  try { bgm.currentTime = 0; } catch { /* not seekable yet */ }
  if (!audioMuted) bgm.play().catch(() => {});
}
let stepI = 0;
let stepT = 0;
let showing = true;
let fade = 0;
const FADE_DUR = 1.15;
let mouth = "closed";
let mouthT = 0.85;
let bob = 0;
let hp = 5;
let iframe = 0;
let castCd = 0;
let ministerFlash = 0;
const fireballs = [];
const beams = [];

const HELP = [
  "PRESS A TO MOVE LEFT",
  "PRESS D TO MOVE RIGHT",
  "PRESS E TO CAST FIREBALL",
  "PRESS W TO JUMP",
  "AVOID THE DARK ENERGY BEAMS",
  "DEFEAT THE MINISTER!",
];

function drawPixelText(text, cx, top, scale) {
  uiCtx.fillStyle = "#f3ecdf";
  const gap = Math.round(scale * 0.7);
  const glyphW = 5 * scale;
  const total = text.length * glyphW + (text.length - 1) * gap;
  let left = Math.round(cx - total / 2);
  for (const ch of text) {
    const rows = FONT[ch];
    if (!rows) continue;
    for (let gy = 0; gy < rows.length; gy++) {
      for (let gx = 0; gx < 5; gx++) {
        if (rows[gy][gx] === "1") uiCtx.fillRect(left + gx * scale, top + gy * scale, scale, scale);
      }
    }
    left += glyphW + gap;
  }
}

function drawHelp() {
  if (phase !== "title") return;
  const scale = 2;
  const gap = scale;
  const glyphW = 5 * scale;
  const lineH = 7 * scale + 8;
  const floatY = Math.sin((bob / 2.9) * Math.PI * 2) * -9;
  const right = canvas.width - 16;
  uiCtx.fillStyle = "#ffffff";
  HELP.forEach((line, i) => {
    const width = line.length * glyphW + (line.length - 1) * gap;
    let left = right - width;
    const top = 22 + i * lineH + floatY;
    for (const ch of line) {
      const rows = FONT[ch];
      if (!rows) continue;
      for (let gy = 0; gy < rows.length; gy++) {
        for (let gx = 0; gx < 5; gx++) {
          if (rows[gy][gx] === "1") uiCtx.fillRect(left + gx * scale, top + gy * scale, scale, scale);
        }
      }
      left += glyphW + gap;
    }
  });
}

function ministerAlpha() {
  if (phase === "fade") return Math.min(1, fade / FADE_DUR);
  if (phase === "fight") return 1;
  return 0;
}

function ministerFaceLeft() {
  return 693 * (canvas.width / 1280) + MINISTER_X;
}

function ministerHitRect() {
  const s = canvas.width / 1280;
  const bobY = Math.sin(bob * 1.7) * 12 + (mouth === "open" ? -6 : 0);
  // Both portraits: thin hat brim starts near source x 693, solid body near 800.
  return {
    left: MINISTER_X + 830 * s,
    top: bobY + 48 * s,
    right: canvas.width - 6,
    bottom: bobY + 680 * s,
  };
}

function spawnBeams() {
  const count = 1 + (Math.random() < 0.55 ? 1 : 0);
  const maxX = Math.max(140, ministerFaceLeft() - 50);
  for (let i = 0; i < count; i++) {
    beams.push({
      x: 70 + Math.random() * (maxX - 70),
      w: 28 + Math.random() * 16,
      t: 0,
      life: 0.78,
      hit: false,
      cue: i === 0,
    });
  }
}

function spawnFireball() {
  const dir = facing < 0 ? -1 : 1;
  // Casting GIF: outstretched hand sits about 66px above the boots and 34px ahead of her center.
  fireballs.push({ x: x + dir * 34, y: footY - 66, vx: dir * 540 });
  playSfx("cast");
}

function spawnExplosion() {
  sparks.length = 0;
  const cx = ministerFaceLeft() + 140;
  const cy = 210;
  const colors = ["#ffe08a", "#ff8a1e", "#e23b16", "#7a32b0", "#fff6e8"];
  for (let i = 0; i < 80; i++) {
    const a = Math.random() * Math.PI * 2;
    const sp = 50 + Math.random() * 260;
    sparks.push({
      x: cx,
      y: cy,
      vx: Math.cos(a) * sp,
      vy: Math.sin(a) * sp,
      life: 0.7 + Math.random() * 0.7,
      size: 8 + Math.random() * 18,
      color: colors[i % colors.length],
    });
  }
}

function showCard(which) {
  const menu = document.getElementById("menu");
  for (const card of menu.querySelectorAll(".card")) card.classList.remove("show");
  menu.style.display = "none";
  syncTouchBar();
  if (!which) return;
  const card = document.getElementById("card-" + which);
  menu.style.display = "flex";
  requestAnimationFrame(() => card.classList.add("show"));
}

function resetArena() {
  phase = "title";
  stepI = 0;
  stepT = 0;
  showing = true;
  fade = 0;
  mouth = "closed";
  mouthT = 0.85;
  hp = 5;
  ministerHp = 45;
  iframe = 0;
  explodeT = 0;
  ministerFlash = 0;
  beams.length = 0;
  fireballs.length = 0;
  sparks.length = 0;
  x = 220;
  footY = GROUND;
  vy = 0;
  grounded = true;
  facing = 1;
  lastMode = "";
  witch.style.filter = "none";
  witch.style.visibility = "hidden";
  bossCtx.setTransform(1, 0, 0, 1, 0, 0);
  bossCtx.globalAlpha = 1;
  bossCtx.globalCompositeOperation = "source-over";
  bossCtx.clearRect(0, 0, boss.width, boss.height);
  fxCtx.clearRect(0, 0, fx.width, fx.height);
  show("idle");
}

function resetToTitle() {
  resetArena();
  showCard("title");
  try { resetBgm(); } catch { /* music can fail without blocking the reset */ }
}

function drawBg() {
  ctx.fillStyle = "#070b18";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.imageSmoothingEnabled = false;
  if (sky) ctx.drawImage(sky, 0, 0, canvas.width, canvas.height);
  if (background && ground) {
    const scale = canvas.width / background.width;
    const top = GROUND - PATH_ROW * scale;
    ctx.drawImage(background, 0, top, background.width * scale, background.height * scale);
    const groundTop = GROUND - GRASS_ROW * scale;
    ctx.drawImage(ground, 0, groundTop, ground.width * scale, ground.height * scale);
  }

  fxCtx.clearRect(0, 0, fx.width, fx.height);
  fxCtx.imageSmoothingEnabled = false;
  for (const beam of beams) {
    const striking = beam.t > 0.4;
    const auraW = beam.w;
    const coreW = beam.w * 0.42;
    fxCtx.fillStyle = striking ? "rgba(92, 28, 150, 0.42)" : "rgba(64, 18, 110, 0.22)";
    fxCtx.fillRect(beam.x - auraW / 2, 0, auraW, GROUND);
    if (striking) {
      fxCtx.fillStyle = "#241038";
      fxCtx.fillRect(beam.x - coreW / 2, 0, coreW, GROUND);
      fxCtx.fillStyle = "#6b2d96";
      fxCtx.fillRect(beam.x - coreW * 0.28, 0, coreW * 0.56, GROUND);
    }
  }
  for (const ball of fireballs) {
    if (!fireballImg) break;
    const bh = 36;
    const bw = bh * (fireballImg.width / fireballImg.height);
    fxCtx.save();
    fxCtx.translate(ball.x, ball.y);
    if (ball.vx < 0) fxCtx.scale(-1, 1);
    fxCtx.drawImage(fireballImg, -bw * 0.75, -bh / 2, bw, bh);
    fxCtx.restore();
  }

  bossCtx.clearRect(0, 0, boss.width, boss.height);
  bossCtx.imageSmoothingEnabled = false;
  if (phase === "explode" || phase === "win") {
    for (const s of sparks) {
      bossCtx.globalAlpha = Math.max(0, s.life);
      bossCtx.fillStyle = s.color;
      bossCtx.fillRect(s.x, s.y, s.size, s.size);
    }
    bossCtx.globalAlpha = 1;
  }

  const alpha = ministerAlpha();
  if (alpha > 0 && phase !== "explode" && phase !== "win") {
    const face = mouth === "open" ? ministerOpen : ministerClosed;
    if (face) {
    const mScale = canvas.width / face.width;
    const bobY = Math.sin(bob * 1.7) * 12 + (mouth === "open" ? -6 : 0);
    bossCtx.save();
    bossCtx.globalAlpha = alpha;
    bossCtx.drawImage(face, MINISTER_X, bobY, face.width * mScale, face.height * mScale);
    if (ministerFlash > 0) {
      bossCtx.globalCompositeOperation = "lighter";
      bossCtx.globalAlpha = alpha * Math.min(1, ministerFlash * 5);
      bossCtx.drawImage(face, MINISTER_X, bobY, face.width * mScale, face.height * mScale);
    }
    bossCtx.restore();
    }
  }

  uiCtx.clearRect(0, 0, ui.width, ui.height);
  if (phase === "countdown" && showing) {
    const label = COUNTDOWN[stepI].text;
    const textScale = label.length > 1 ? 14 : 22;
    const blockH = 7 * textScale;
    drawPixelText(label, canvas.width / 2, canvas.height * 0.34 - blockH / 2, textScale);
  }
  if (phase === "fight" || phase === "down" || phase === "explode") {
    for (let i = 0; i < 5; i++) {
      uiCtx.fillStyle = i < hp ? "#c44040" : "#3a2428";
      uiCtx.fillRect(18 + i * 22, 18, 16, 16);
    }
  }
  drawHelp();
  if (phase === "fight") {
    uiCtx.fillStyle = "#3a2428";
    uiCtx.fillRect(canvas.width - 188, 18, 160, 12);
    uiCtx.fillStyle = "#c9a86c";
    uiCtx.fillRect(canvas.width - 188, 18, 160 * (ministerHp / 45), 12);
  }
}

function placeWitch() {
  const pre = clips[mode]?.img;
  if (!pre?.naturalWidth) return;
  const scale = DISPLAY_H / pre.naturalHeight;
  const dw = pre.naturalWidth * scale;
  const dh = pre.naturalHeight * scale;
  const footRow = FOOT_ROW[mode] ?? 582;
  const inset = dh * (1 - footRow / pre.naturalHeight);
  const view = canvas.clientWidth / canvas.width;
  witch.style.width = `${dw * view}px`;
  witch.style.height = `${dh * view}px`;
  witch.style.left = `${(x - dw / 2) * view}px`;
  witch.style.top = `${(footY - dh + inset) * view}px`;
  witch.style.visibility = phase === "title" ? "hidden" : "visible";
  witch.style.filter = iframe > 0 && phase !== "down" && Math.floor(iframe * 16) % 2 === 0 ? "brightness(2.4)" : "none";
  witch.style.transform = facing < 0 ? "scaleX(-1)" : "scaleX(1)";
}

let last = performance.now();
function tick(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  bob += dt;
  iframe = Math.max(0, iframe - dt);
  castCd = Math.max(0, castCd - dt);
  ministerFlash = Math.max(0, ministerFlash - dt);

  if (phase === "countdown") {
    const step = COUNTDOWN[stepI];
    stepT += dt;
    if (showing && stepT >= step.hold) {
      showing = false;
      stepT = 0;
    } else if (!showing && stepT >= step.gap) {
      stepI += 1;
      stepT = 0;
      showing = true;
      if (stepI >= COUNTDOWN.length) phase = "fade";
    }
  } else if (phase === "fade") {
    fade += dt;
    if (fade >= FADE_DUR) {
      phase = "fight";
      mouth = "closed";
      mouthT = 0.7 + Math.random() * 0.4;
    }
  } else if (phase === "explode") {
    explodeT += dt;
    for (const s of sparks) {
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.vy += 80 * dt;
      s.life -= dt * 0.7;
    }
    if (explodeT > 1.45) {
      phase = "win";
      showCard("win");
    }
  } else if (phase === "fight") {
    mouthT -= dt;
    if (mouthT <= 0) {
      if (mouth === "closed") {
        mouth = "open";
        mouthT = 0.38 + Math.random() * 0.22;
        playSfx("mouth");
        spawnBeams();
      } else {
        mouth = "closed";
        mouthT = 0.62 + Math.random() * 0.55;
      }
    }
  }

  const alive = phase === "countdown" || phase === "fade" || phase === "fight";
  let dir = 0;
  if (alive && wantsLeft()) dir -= 1;
  if (alive && wantsRight()) dir += 1;
  if (dir !== 0) facing = dir;

  if (alive && grounded && wantsJump()) {
    vy = JUMP_V;
    grounded = false;
  }

  if (!grounded) {
    vy += GRAV * dt;
    footY += vy * dt;
    if (footY >= GROUND) {
      footY = GROUND;
      vy = 0;
      grounded = true;
    } else if (alive) {
      show("jump");
    }
  }

  if (alive && wantsCast() && castCd <= 0) {
    castCd = 0.42;
    spawnFireball();
  }

  const rightLimit = phase === "fight" || phase === "fade" ? ministerFaceLeft() - 24 : canvas.width - 70;
  if (alive && dir !== 0) x += dir * RUN * dt;
  if (grounded && alive) {
    if (dir !== 0) show(wantsCast() ? "cast" : "run");
    else if (wantsCast()) show("cast");
    else show("idle");
  }
  x = Math.max(70, Math.min(rightLimit, x));

  for (const ball of fireballs) ball.x += ball.vx * dt;
  for (let i = fireballs.length - 1; i >= 0; i--) {
    const ball = fireballs[i];
    if (ball.x < -80 || ball.x > canvas.width + 80) fireballs.splice(i, 1);
    else if (phase === "fight") {
      const hit = ministerHitRect();
      if (ball.x >= hit.left && ball.x <= hit.right && ball.y >= hit.top && ball.y <= hit.bottom) {
        ministerFlash = 0.15;
        ministerHp -= 1;
        playSfx("land");
        fireballs.splice(i, 1);
        if (ministerHp <= 0) {
          phase = "explode";
          explodeT = 0;
          beams.length = 0;
          spawnExplosion();
        }
      }
    }
  }

  for (let i = beams.length - 1; i >= 0; i--) {
    const beam = beams[i];
    beam.t += dt;
    if (beam.cue && !beam.cued && beam.t > 0.4) {
      beam.cued = true;
      playSfx("lightning");
    }
    const striking = beam.t > 0.4 && beam.t < beam.life;
    if (striking && !beam.hit && iframe <= 0 && Math.abs(beam.x - x) < beam.w / 2 + 26) {
      beam.hit = true;
      hp -= 1;
      iframe = 0.7;
      if (hp <= 0) {
        phase = "down";
        mouth = "open";
        beams.length = 0;
        witch.src = `./gifs/witch_defeated.gif?once=${Date.now()}`;
        lastMode = "defeated";
        showCard("lose");
      }
    }
    if (beam.t >= beam.life) beams.splice(i, 1);
  }

  drawBg();
  placeWitch();
  requestAnimationFrame(tick);
}

const muteBox = document.getElementById("mute");
const muteFab = document.getElementById("btn-mute");
let musicOn = false;

function syncMuteUi() {
  if (muteBox) muteBox.checked = audioMuted;
  if (muteFab) {
    muteFab.textContent = audioMuted ? "Sound off" : "Sound on";
    muteFab.setAttribute("aria-pressed", audioMuted ? "true" : "false");
    muteFab.title = audioMuted ? "Unmute all sound" : "Mute all sound";
  }
}

function setAudioMuted(muted) {
  audioMuted = muted;
  try {
    localStorage.setItem(AUDIO_MUTE_KEY, muted ? "1" : "0");
  } catch {
    /* ignore */
  }
  masterGain.gain.value = muted ? 0 : 1;
  bgm.muted = muted;
  syncMuteUi();
  if (muted) {
    bgm.pause();
    stopAllSfx();
    return;
  }
  if (actx.state === "suspended") void actx.resume();
  if (musicOn) bgm.play().catch(() => {});
}

function ensureBgm() {
  if (!bgm.getAttribute("src")) {
    bgm.src = "./audio/background_music.mp3";
  }
  musicOn = true;
  bgm.muted = audioMuted;
  if (actx.state === "suspended") void actx.resume();
  if (audioMuted) return;
  const start = () => {
    if (musicOn && !audioMuted) bgm.play().catch(() => {});
  };
  start();
  if (bgm.readyState < 2) bgm.addEventListener("canplay", start, { once: true });
}

syncMuteUi();
muteBox?.addEventListener("change", () => setAudioMuted(muteBox.checked));
muteFab?.addEventListener("click", () => setAudioMuted(!audioMuted));
document.getElementById("btn-play").addEventListener("click", () => {
  resetArena();
  ensureBgm();
  showCard("");
  phase = "countdown";
  witch.style.visibility = "visible";
  syncTouchBar();
});
document.getElementById("btn-again").addEventListener("click", resetToTitle);
document.getElementById("btn-retry").addEventListener("click", resetToTitle);

showCard("title");
requestAnimationFrame(tick);

Promise.all([
  loadLayer("./layers/sky.jpg?v=1").then((img) => { sky = img; }),
  loadLayer("./layers/background.jpg?v=1").then((img) => { background = keyNearBlack(img); }),
  loadLayer("./layers/ground.jpg?v=1").then((img) => { ground = keyNearBlack(img, 8); }),
]).catch(() => {});

Promise.all([
  loadLayer("./boss/minister-closed.png?v=1").then((img) => { ministerClosed = keyNearBlack(img, 12); }),
  loadLayer("./boss/minister-open.png?v=1").then((img) => { ministerOpen = keyNearBlack(img, 12); }),
  loadLayer("./fx/fireball.png?v=1").then((img) => { fireballImg = keyNearBlack(img, 12); }),
]).catch(() => {});

Promise.all(PLAY.map(async (key) => {
  clips[key] = await loadGif(GIF_FILES[key]);
})).then(() => {
  show(mode);
}).catch(() => {});
})();
